const json = (value, status = 200) =>
  Response.json(value, { status, headers: { "Cache-Control": "no-store" } });
const fail = (status) => json({ error: status }, status);
const valid = (s, n) =>
  typeof s === "string" && s.trim().length > 0 && s.length <= n;
const catalog = async (db) =>
  (
    await db.prepare("SELECT * FROM products ORDER BY id DESC").all()
  ).results.map((p) => ({ ...p, photos: JSON.parse(p.photos), price: 0 }));
async function order(db, b) {
  const { name, phone, address, notes = "", items, online } = b;
  if (
    !valid(name, 120) ||
    typeof phone !== "string" ||
    !/^\d{10}$/.test(phone) ||
    !valid(address, 500) ||
    typeof notes !== "string" ||
    notes.length > 2000 ||
    online ||
    !Array.isArray(items) ||
    !items.length ||
    items.length > 100
  )
    return fail(400);
  const products = await catalog(db),
    lines = [];
  for (const item of items) {
    const p = products.find((p) => p.id === item?.id);
    if (
      !p ||
      item.price !== 0 ||
      !Number.isInteger(item.qty) ||
      item.qty < p.minimum ||
      item.qty > 100000
    )
      return fail(409);
    lines.push(item.qty + " × " + p.name);
  }
  const id = crypto.randomUUID();
  await db
    .prepare("INSERT INTO orders VALUES(?,?,?,?)")
    .bind(
      id,
      JSON.stringify({
        name,
        phone,
        address,
        notes,
        lines,
        date: new Date(),
        total: 0,
      }),
      "Received",
      "Quote requested",
    )
    .run();
  return json({ id, total: 0, gateway: null });
}
const media = /^\/media\/[a-f0-9-]{36}$/;
async function admin(env, b) {
  const db = env.DB;
  if (b.status) {
    if (
      ![
        "Received",
        "Confirmed",
        "Dispatched",
        "Completed",
        "Cancelled",
      ].includes(b.status) ||
      !valid(b.id, 36)
    )
      return fail(400);
    await db
      .prepare("UPDATE orders SET status=? WHERE id=?")
      .bind(b.status, b.id)
      .run();
    return json(true);
  }
  const { id, name, category, minimum, description, photos, image } = b;
  const prev = Number.isSafeInteger(id)
    ? await db.prepare("SELECT * FROM products WHERE id=?").bind(id).first()
    : null;
  if (id !== undefined && !prev) return fail(404);
  const old = prev ? [prev.image, ...JSON.parse(prev.photos)] : [];
  let keep = [];
  if (b.remove) {
    if (!prev) return fail(400);
    await db.prepare("DELETE FROM products WHERE id=?").bind(id).run();
  } else {
    if (
      !valid(name, 150) ||
      !valid(description, 3000) ||
      !Number.isInteger(category) ||
      category < 0 ||
      category > 10 ||
      !Number.isInteger(minimum) ||
      minimum < 1 ||
      minimum > 100000 ||
      !Array.isArray(photos) ||
      photos.length > 3
    )
      return fail(400);
    const images = [image, ...photos];
    if (
      !images.every(
        (src) =>
          old.includes(src) ||
          (valid(src, 2000000) &&
            /^data:image\/(webp|png|jpeg);base64,/.test(src)),
      )
    )
      return fail(400);
    for (const src of images) {
      if (old.includes(src)) {
        keep.push(src);
        continue;
      }
      const [header, data] = src.split(",");
      const key = "/media/" + crypto.randomUUID();
      await db
        .prepare("INSERT INTO photos VALUES(?,?,?)")
        .bind(key.slice(7), header.slice(5, -7), data)
        .run();
      keep.push(key);
    }
    const fields = [
      name.trim(),
      category,
      minimum,
      keep[0],
      description.trim(),
      JSON.stringify(keep.slice(1)),
    ];
    if (prev)
      await db
        .prepare(
          "UPDATE products SET name=?,category=?,minimum=?,image=?,description=?,photos=? WHERE id=?",
        )
        .bind(...fields, id)
        .run();
    else
      await db
        .prepare(
          "INSERT INTO products(name,category,minimum,image,description,photos) VALUES(?,?,?,?,?,?)",
        )
        .bind(...fields)
        .run();
  }
  const removed = old
    .filter((x) => media.test(x) && !keep.includes(x))
    .map((x) => x.slice(7));
  if (removed.length)
    await db.batch(
      removed.map((k) => db.prepare("DELETE FROM photos WHERE key=?").bind(k)),
    );
  return json(true);
}
export default {
  async fetch(req, env) {
    try {
      const url = new URL(req.url),
        path = url.pathname;
      if (path === "/")
        return env.ASSETS.fetch(new Request(new URL("/index.html", url), req));
      if (req.method === "GET" && media.test(path)) {
        const obj = await env.DB.prepare(
          "SELECT mime,data FROM photos WHERE key=?",
        )
          .bind(path.slice(7))
          .first();
        if (!obj) return fail(404);
        return new Response(Uint8Array.fromBase64(obj.data), {
          headers: {
            "Content-Type": obj.mime,
            "Cache-Control": "public,max-age=86400",
            "X-Content-Type-Options": "nosniff",
          },
        });
      }
      if (req.method === "GET" && path === "/api")
        return json({ products: await catalog(env.DB), key: null });
      if (!["/api/admin", "/api/order"].includes(path)) return fail(404);
      if (
        !(
          await env.LIMIT.limit({
            key: req.headers.get("CF-Connecting-IP") || "local",
          })
        ).success
      )
        return fail(429);
      if (path === "/api/admin") {
        if (
          !env.ADMIN_TOKEN ||
          req.headers.get("Authorization") !== "Bearer " + env.ADMIN_TOKEN
        )
          return fail(401);
        if (req.method === "GET")
          return json(
            (
              await env.DB.prepare(
                "SELECT * FROM orders ORDER BY rowid DESC",
              ).all()
            ).results,
          );
      }
      if (
        req.method !== "POST" ||
        !req.headers.get("Content-Type")?.startsWith("application/json")
      )
        return fail(400);
      if (
        Number(req.headers.get("Content-Length")) >
        (path === "/api/order" ? 32000 : 8500000)
      )
        return fail(413);
      const body = await req.json().catch(() => null);
      if (!body) return fail(400);
      return await (path === "/api/order"
        ? order(env.DB, body)
        : admin(env, body));
    } catch (err) {
      console.error(err.name);
      return fail(500);
    }
  },
};
