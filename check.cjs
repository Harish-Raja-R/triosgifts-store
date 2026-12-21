const { chromium } = require("playwright-core");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    let p = await b.newPage({ viewport: { width: 1440, height: 950 } });
    p.setDefaultTimeout(3500);
    p.on("dialog", (d) => {
      console.log(d.message());
      d.dismiss();
    });
    p.on("response", (r) => {
      if (r.status() > 399) console.log(r.url(), r.status());
    });
    p.on("pageerror", console.log);
    let url = "http://127.0.0.1:3067";
    await p.goto(url);
    await p.waitForTimeout(1500);
    async function snap(w) {
      await p.screenshot({ path: "/tmp/trios" + w + ".png" });
      await require("sharp")("/tmp/trios" + w + ".png")
        .resize(w)
        .toFile("/tmp/tri" + w + ".jpg");
    }
    await snap(720);
    await p.setViewportSize({ width: 390, height: 844 });
    await snap(300);
    await p.click("article button");
    await p.click("#panel button:has-text('Add to cart')");
    await p.click("text=Checkout");
    for (let [name, value] of Object.entries({
      name: "Test",
      address: "Test",
      phone: "1234567890",
    }))
      await p.fill("[name=" + name + "]", value);
    await p.click("text=Submit order request");
    await p.waitForSelector("text=Request received");
    await p.goto(url + "/admin.html");
    await p.fill("input", process.env.ADMIN_TOKEN);
    await p.click("button");
    await p.click("summary");
    await p.click("text=New product");
    await p.fill("[name=name]", "Test");
    await p.fill("[name=description]", "A test gift");
    await p.setInputFiles("#photo", ["public/p5.webp", "public/p8.webp"]);
    await p.click("text=Make cover");
    await p.click("text=Save product");
    await p.waitForSelector('.row span:text-is("Test")');
    await p.goto(url);
    await p.click("[aria-label=Search]");
    await p.fill("#panel input", "Test");
    await p.click("#hits button");
    await p.click(".thumbs button:last-child");
    await p.click(".preview");
    await p.click("#zoom");
    await p.click("text=Enquire on Instagram");
    await p.waitForSelector("#msg");
    console.log("passed");
  } finally {
    await b.close();
  }
})();
