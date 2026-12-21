let products = [],
  key,
  cart = JSON.parse(localStorage.cart || "{}"),
  likes = JSON.parse(localStorage.likes || "[]"),
  visible = [];
const find = (id) => products.find((p) => p.id == id),
  lines = () => products.filter((p) => cart[p.id]),
  total = () => lines().reduce((s, p) => s + p.price * cart[p.id], 0);
function save() {
  localStorage.cart = JSON.stringify(cart);
  count.textContent = lines().reduce((s, p) => s + cart[p.id], 0);
}
function modal(title, body) {
  panel.innerHTML =
    "<div class=row><h3>" +
    esc(title) +
    '</h3><button aria-label=Close onclick="panel.close()"><i data-lucide=x></i></button></div>' +
    body;
  icons();
  panel.showModal();
  panel.scrollTop = 0;
}
function about() {
  panel.close();
  document.getElementById("about").scrollIntoView();
}
function slide(i) {
  let [title, sub, action, id] = [
    [
      "Thoughtfully Curated<br>Gifts for <em>Every Occasion</em>",
      "Tell us your occasion, quantity and budget. We’ll help you choose the right gifts.",
      "Explore Gifts",
      -1,
    ],
    [
      "A Personal Touch<br>for <em>Every Gift</em>",
      "Choose a monogram or share a custom message to make your gift their own.",
      "Personalised Gifts",
      5,
    ],
    [
      "Say Thank You<br>to <em>Your Team</em>",
      "Plan a gift for each employee, new joiner or client with our corporate collection.",
      "Corporate Gifting",
      3,
    ],
  ][i];
  copy.innerHTML =
    "<small>Trios Gifts</small><h1>" +
    title +
    "</h1><p>" +
    sub +
    '</p><button class=cta onclick="shop(' +
    id +
    ')">' +
    action +
    " <i data-lucide=arrow-right></i></button>";
  copy.innerHTML +=
    '<a class="heroChat" href="https://wa.me/919344011409?text=Hi%20Trios%20Gifts%2C%20please%20help%20me%20choose%20gifts." target="_blank"><i data-lucide="message-circle"></i> Chat on WhatsApp</a>';
  const group = document.createElement("div");
  group.className = "heroActions";
  group.append(copy.querySelector(".heroChat"), copy.querySelector(".cta"));
  copy.append(group);
  dots.innerHTML = [0, 1, 2]
    .map(
      (n) =>
        '<button aria-label="Slide ' +
        (n + 1) +
        '" class="' +
        (i === n ? "active" : "") +
        '" onclick="slide(' +
        n +
        ')"></button>',
    )
    .join("");
  icons();
}
function menu() {
  modal(
    "Shop by Category",
    '<button class=row onclick="shop()">All Gifts</button>' +
      cats
        .map(
          (c, i) =>
            '<button class=row onclick="shop(' + i + ')">' + c + " →</button>",
        )
        .join("") +
      '<button class=row onclick="about()">About Us</button><a class=row href="#contact" onclick="panel.close()">Contact Us</a>',
  );
}
let limit = 8;
function shop(i = -1, scroll = true) {
  panel.close();
  limit = 8;
  heading.textContent = cats[i] || "Explore Gifts";
  tabs.innerHTML = [
    [-1, "All Gifts"],
    [6, "Gift Hampers"],
    [8, "Cake Tins"],
    [9, "Trays"],
    [10, "Wooden Artefacts"],
  ]
    .map(
      ([n, t]) =>
        '<button class="' +
        (n == i ? "active" : "") +
        '" onclick="shop(' +
        n +
        ')">' +
        t +
        "</button>",
    )
    .join("");
  visible = products.filter(
    (p) => i == -1 || p.category == i || (i == -2 && p.price < 200),
  );
  render();
  if (scroll) collection.scrollIntoView();
}
const pic = (p) =>
  '<img onload="if(this.naturalWidth>1.6*this.naturalHeight)this.classList.add(&quot;wide&quot;)" src="' +
  esc(p.image) +
  '" alt="' +
  esc(p.name) +
  '">';
function enquiry(p) {
  return (
    "Hi Trios Gifts, could you share pricing and availability for " +
    p.name +
    " (TG" +
    p.id +
    ")?" +
    (location.hostname === "localhost" || location.hostname === "127.0.0.1"
      ? ""
      : " " + location.origin + "/?gift=" + p.id)
  );
}
function render() {
  more.hidden = limit >= visible.length;
  grid.innerHTML =
    visible
      .slice(0, limit)
      .map(
        (p) =>
          `<article><button onclick="detail(${p.id})">${pic(p)}<h3>${esc(p.name)}</h3></button><button class=like aria-label="Save gift" onclick="like(${p.id})"><i data-lucide=heart fill="${likes.includes(p.id) ? "currentColor" : "none"}"></i></button><div class=actions><a target=_blank href="https://wa.me/919344011409?text=${encodeURIComponent(enquiry(p))}"><i data-lucide=message-circle></i> Ask for price</a><button title="Instagram enquiry" aria-label="Instagram enquiry" onclick="insta(${p.id})">Instagram</button><button aria-label="Add to cart" onclick="add(${p.id})">Add to cart</button></div></article>`,
      )
      .join("") ||
    wa("Hi Trios Gifts, please share your " + heading.textContent + " range.");
  icons();
}
function like(id) {
  likes = likes.includes(id) ? likes.filter((x) => x !== id) : likes.concat(id);
  localStorage.likes = JSON.stringify(likes);
  render();
}
function detail(id) {
  const p = find(id),
    images = [p.image, ...p.photos];
  modal(
    p.name,
    `<button class=preview aria-label="Enlarge photo" onclick="large.src=mainPhoto.src;zoom.showModal()"><img id=mainPhoto src="${esc(p.image)}" alt="${esc(p.name)}"><i data-lucide=zoom-in></i></button>
${images.length > 1 ? "<div class=thumbs>" + images.map((src) => '<button onclick="mainPhoto.src=this.firstChild.src"><img alt="Product view" src="' + esc(src) + '"></button>').join("") + "</div>" : ""}
<p>${esc(p.description)}</p><div class=ref>TG${id} · Price on enquiry ${p.minimum > 1 ? " · Minimum " + p.minimum : ""}</div>
${wa(enquiry(p))}<button class="cta ig" onclick="insta(${id})">Enquire on Instagram ↗</button><button class="cta outline" onclick="add(${id})">Add to cart</button>`,
  );
}
const results = (list) =>
  list
    .map(
      (p) =>
        '<button class=row onclick="detail(' +
        p.id +
        ')">' +
        pic(p) +
        "<span>" +
        esc(p.name) +
        "</span>" +
        "Enquire →" +
        "</button>",
    )
    .join("") || "<p>No gifts found.</p>";
function wishlist() {
  modal("Wishlist", results(products.filter((p) => likes.includes(p.id))));
}
function match(t) {
  return products.filter((p) =>
    (p.name + " " + cats[p.category] + " TG" + p.id + " " + p.description)
      .toLowerCase()
      .includes(t.toLowerCase().trim()),
  );
}
function searchBox() {
  modal(
    "Search gifts",
    '<input autofocus placeholder="Search by occasion or gift" oninput="hits.innerHTML=results(match(this.value))"><div id=hits>' +
      results(products) +
      "</div>",
  );
}
function add(id, n) {
  cart[id] = Math.max(
    find(id).minimum,
    (cart[id] || 0) + (n ?? find(id).minimum),
  );
  save();
  bag();
}
function summary() {
  return (
    "Hello Trios Gifts, Please quote for\n" +
    lines()
      .map((p) => cart[p.id] + " × " + p.name)
      .join("\n")
  );
}
function insta(id) {
  modal(
    "Instagram enquiry",
    "<p>Copy your message and paste it in a message to @triosgifts.</p><textarea rows=6 readonly id=msg>" +
      esc(id ? enquiry(find(id)) : summary()) +
      "</textarea><button class=cta onclick=\"msg.select();navigator.clipboard.writeText(msg.value).then(()=>this.textContent='Copied')\">Copy message</button><a class=cta target=_blank href=https://www.instagram.com/triosgifts/>Open Instagram ↗</a>",
  );
}
function bag() {
  modal(
    "Your cart",
    lines().length
      ? lines()
          .map(
            (p) =>
              `<div class=row>${pic(p)}<span>${esc(p.name)}<br>Quantity<input aria-label=Quantity type=number min=${p.minimum} max=100000 value=${cart[p.id]} onchange="cart[${p.id}]=Math.min(100000,Math.max(${p.minimum},Math.floor(+this.value)));save();bag()"></span><button onclick="delete cart[${p.id}];save();bag()">Remove</button></div>`,
          )
          .join("") +
          "<p>We’ll confirm prices after your enquiry.</p>" +
          wa(summary()) +
          '<button class="cta ig" onclick="insta()">Enquire on Instagram</button><button class="cta outline" onclick="checkout()">Checkout</button>'
      : '<p>Your cart is empty.</p><button class=cta onclick="shop()">Explore gifts</button>',
  );
}
function checkout() {
  modal(
    "Checkout",
    "<p>" +
      esc(summary()).replaceAll("\n", "<br>") +
      '</p><form id=order><input required name=name placeholder="Full name"><input required name=phone inputmode=numeric pattern="[0-9]{10}" placeholder="10-digit phone"><textarea required name=address placeholder="Delivery city and PIN code"></textarea><textarea name=notes placeholder="Occasion, event date and customisation"></textarea><p>We’ll use these details to contact you about your order. For requests, we’ll confirm availability, shipping and final pricing before payment.</p><button class=cta>Submit order request</button>' +
      (key
        ? "<button class=cta value=pay>Pay " + money(total()) + "</button>"
        : "") +
      "</form>",
  );
  order.onsubmit = async (e) => {
    e.preventDefault();
    let form = e.target,
      online = e.submitter.value === "pay";
    form.querySelectorAll("button").forEach((b) => (b.disabled = true));
    try {
      let data = {
        ...Object.fromEntries(new FormData(form)),
        online,
        items: lines().map(({ id, price }) => ({ id, price, qty: cart[id] })),
      };
      let res = await fetch("/api/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw Error();
      let o = await res.json();
      function done(text) {
        cart = {};
        save();
        modal(
          text,
          "<p>Order reference " +
            o.id +
            "</p>" +
            wa("Hello, my order reference is " + o.id),
        );
      }
      if (!online) return done("Request received");
      new Razorpay({
        key,
        order_id: o.gateway,
        name: "Trios Gifts",
        modal: { ondismiss: () => done("Payment pending") },
        handler: async (data) => {
          let ok = await fetch("/api/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data),
          }).catch(() => null);
          done(ok?.ok ? "Payment received" : "Payment pending verification");
        },
      }).open();
    } catch {
      alert(
        "Could not confirm your order. Please check with us before retrying.",
      );
      bag();
    }
  };
}
function chat() {
  modal(
    "Gift assistant",
    '<p>Welcome! Tell me the occasion or the type of gift.</p><button class=row onclick="answer(\'wedding\')">Wedding gifts</button><button class=row onclick="answer(\'cake tins\')">Cake tins</button><div id=reply></div><form onsubmit="event.preventDefault();answer(this.elements[0].value)"><input required placeholder="Ask about gifts or delivery"><button class=cta>Ask</button></form>' +
      wa("Hi, I need help choosing gifts."),
  );
}
function answer(t) {
  let n = t.match(/\d+/),
    word = t
      .toLowerCase()
      .match(
        /wedding|baby|corporate|kids|hamper|festival|tray|wood|cake|personal|diya|potli|elephant|bunny|brass|shower/,
      ),
    a = n
      ? []
      : match(word?.[0] || (n ? "" : t)).filter((p) => !n || p.price <= +n[0]);
  reply.innerHTML =
    "<p>" +
    esc(t) +
    "</p>" +
    (/ship|delivery|when/i.test(t)
      ? "Share your PIN code and event date on WhatsApp for a delivery estimate."
      : a.length
        ? "These may suit you." + results(a.slice(0, 4))
        : "For prices and custom requests, share your quantity with us on WhatsApp.");
}
if (sessionStorage.seen) welcome.remove();
sessionStorage.seen = 1;
slide(0);
occasions.innerHTML = cats
  .slice(0, 8)
  .map(
    (c, i) =>
      '<button onclick="shop(' +
      i +
      ')"><img src="/' +
      [0, 1, 2, 3, 4, 5, 6, 7][i] +
      '.webp">' +
      [
        "Wedding<br>Return Gifts",
        "Seemantham &<br>Baby Shower",
        "Baby Name<br>Ceremony Gifts",
        "Corporate<br>Gifting",
        "Festival<br>Gifts",
        "Personalised<br>Gifts",
        "Gift<br>Hampers",
        "Kids<br>Return Gifts",
      ][i] +
      "</button>",
  )
  .join("");
fetch("/api")
  .then((r) => r.json())
  .then((data) => {
    products = data.products;
    const priority = [6, 5, 20, 28, 15, 38, 31, 7];
    const rank = (p) => {
      let n = priority.indexOf(+p.image.slice(2, -5));
      return n < 0 ? 100 : n;
    };
    products.sort((a, b) => rank(a) - rank(b));
    key = data.key;
    if (key) {
      let s = document.createElement("script");
      s.src = "https://checkout.razorpay.com/v1/checkout.js";
      document.head.append(s);
    }
    save();
    shop(-1, false);
    const gift = Number(new URLSearchParams(location.search).get("gift"));
    if (find(gift)) detail(gift);
  })
  .catch(
    () => (grid.textContent = "Catalogue unavailable. Please contact us."),
  );
