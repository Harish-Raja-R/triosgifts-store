const express = require("express"),
  app = express(),
  env = process.env,
  db = new (require("node:sqlite").DatabaseSync)(env.DB || "trios.sqlite"),
  crypto = require("node:crypto");
const pay =
  env.RAZORPAY_KEY_ID &&
  env.RAZORPAY_KEY_SECRET &&
  new (require("razorpay"))({
    key_id: env.RAZORPAY_KEY_ID,
    key_secret: env.RAZORPAY_KEY_SECRET,
  });
db.exec(
  "CREATE TABLE IF NOT EXISTS products(id INTEGER PRIMARY KEY AUTOINCREMENT,name TEXT,category INTEGER,price INTEGER,minimum INTEGER,image TEXT,description TEXT);CREATE TABLE IF NOT EXISTS orders(id TEXT PRIMARY KEY,details TEXT,status TEXT,payment TEXT,gateway TEXT)",
);
db.exec(
  "CREATE TABLE IF NOT EXISTS gallery(product INTEGER PRIMARY KEY, photos TEXT)",
);
if (!db.prepare("pragma user_version").get().user_version) {
  db.exec("begin");
  const fresh = !db
    .prepare("select * from sqlite_sequence where name='products'")
    .get();
  const seeds = require("./catalog.json");
  for (const [i, name, category, description, extras] of seeds) {
    const image = "/p" + i + ".webp";
    let id;
    if (fresh)
      id = db
        .prepare("insert into products values(NULL,?,?,?,?,?,?)")
        .run(name, category, 0, 1, image, description).lastInsertRowid;
    else
      id = db
        .prepare(
          "update products set name=?,category=?,description=? where image=? and description=? returning id",
        )
        .get(
          name,
          category,
          description,
          image,
          "Ask about available colours, quantities and customisation.",
        )?.id;
    if (id)
      db.prepare("insert or replace into gallery values(?,?)").run(
        id,
        JSON.stringify(extras.map((j) => "/p" + j + ".webp")),
      );
  }
  for (const i of [8, 16, 22, 24, 33, 35, 39])
    db.prepare("delete from products where image=? and description=?").run(
      "/p" + i + ".webp",
      "Ask about available colours, quantities and customisation.",
    );
  db.exec("pragma user_version=1;commit");
}
db.exec(
  "create table if not exists media(path text primary key, mime text, data blob)",
);
function storePhoto(src) {
  if (!src.startsWith("data:")) return src;
  const [head, body] = src.split(",");
  const path = "/media/" + crypto.randomUUID();
  db.prepare("insert into media values(?,?,?)").run(
    path,
    head.slice(5, -7),
    Buffer.from(body, "base64"),
  );
  return path;
}
app.get("/media/:id", (q, r) => {
  const item = db.prepare("select * from media where path=?").get(q.path);
  if (!item) return r.sendStatus(404);
  r.type(item.mime)
    .set("Cache-Control", "public,max-age=86400")
    .send(Buffer.from(item.data));
});
const catalog = () =>
  db
    .prepare(
      "select products.*,photos from products left join gallery on product=id order by id desc",
    )
    .all()
    .map((p) => ({ ...p, photos: JSON.parse(p.photos || "[]") }));
app.use(express.static("public"), express.json({ limit: "9mb" }));
app.get("/api", (q, r) => r.json({ products: catalog(), key: null }));
app.use(
  "/api",
  require("express-rate-limit").rateLimit({ windowMs: 60000, limit: 40 }),
);
app.use("/api/admin", (q, r, next) =>
  env.ADMIN_TOKEN && q.headers.authorization === "Bearer " + env.ADMIN_TOKEN
    ? next()
    : r.sendStatus(401),
);
app.get("/api/admin", (q, r) =>
  r
    .set("Cache-Control", "no-store")
    .json(db.prepare("select * from orders order by rowid desc").all()),
);
app.post("/api/admin", (q, r) => {
  let {
    id,
    name,
    category,
    price,
    minimum,
    image,
    description,
    status,
    remove,
    photos = [],
  } = q.body;
  if (
    status &&
    ["Received", "Confirmed", "Dispatched", "Completed", "Cancelled"].includes(
      status,
    )
  )
    db.prepare("update orders set status=? where id=?").run(status, id);
  else if (remove) {
    db.prepare("delete from products where id=?").run(id);
    db.prepare("delete from gallery where product=?").run(id);
  } else if (
    name &&
    Array.isArray(photos) &&
    photos.length <= 3 &&
    photos.every((x) =>
      /^([/]media[/][a-f0-9-]+$|[/]p[0-9]+[.]webp|data:image[/](jpeg|png|webp);base64,)/.test(
        x,
      ),
    ) &&
    Number.isInteger(category) &&
    category >= 0 &&
    category <= 10 &&
    price === 0 &&
    [minimum].every((x) => Number.isInteger(x) && x > 0 && x <= 100000) &&
    /^(https:\/\/|\/|data:image\/(jpeg|png|webp);base64,)/.test(image)
  ) {
    image = storePhoto(image);
    photos = photos.map(storePhoto);
    const result = db
      .prepare("insert or replace into products values(?,?,?,?,?,?,?)")
      .run(
        id || null,
        name,
        category,
        price,
        minimum,
        image,
        description || "",
      );
    db.prepare("insert or replace into gallery values(?,?)").run(
      id || result.lastInsertRowid,
      JSON.stringify(photos),
    );
  } else return r.sendStatus(400);
  r.json(true);
});
app.post("/api/order", async (q, r) => {
  const { name, phone, address, notes, items, online } = q.body;
  if (
    !name?.trim() ||
    !/^\d{10}$/.test(phone) ||
    !address?.trim() ||
    !Array.isArray(items) ||
    !items.length ||
    items.length > 100 ||
    online
  )
    return r.sendStatus(400);
  let list = catalog(),
    total = 0,
    lines = [];
  for (let { id, qty, price } of items) {
    let p = list.find((p) => p.id === id);
    if (
      !p ||
      p.price !== price ||
      !Number.isInteger(qty) ||
      qty < p.minimum ||
      qty > 100000
    )
      return r.sendStatus(409);
    total += qty * price;
    lines.push(qty + " × " + p.name);
  }
  let id = crypto.randomUUID(),
    gateway = online
      ? (
          await pay.orders.create({
            amount: total * 100,
            currency: "INR",
            receipt: id,
          })
        ).id
      : null;
  db.prepare("insert into orders values(?,?,?,?,?)").run(
    id,
    JSON.stringify({
      date: new Date(),
      name,
      phone,
      address,
      notes,
      lines,
      total,
    }),
    "Received",
    online ? "Pending" : "Quote requested",
    gateway,
  );
  r.json({ id, gateway, total });
});
app.post("/api/verify", async (q, r) => {
  let {
    razorpay_order_id: g,
    razorpay_payment_id: p,
    razorpay_signature: s,
  } = q.body;
  if (
    !pay ||
    crypto
      .createHmac("sha256", env.RAZORPAY_KEY_SECRET)
      .update(g + "|" + p)
      .digest("hex") !== s
  )
    return r.sendStatus(400);
  let info = await pay.payments.fetch(p);
  if (info.status !== "captured" || info.order_id !== g)
    return r.sendStatus(409);
  db.prepare("update orders set payment='Paid' where gateway=?").run(g);
  r.json(true);
});
app.use((err, q, r, next) => r.sendStatus(500));
app.listen(env.PORT || 3000, env.HOST || "127.0.0.1");
