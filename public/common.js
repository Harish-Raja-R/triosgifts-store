const cats = [
  "Wedding Return Gifts",
  "Seemantham & Baby Shower Gifts",
  "Baby Name Ceremony Gifts",
  "Corporate Gifting",
  "Festival Gifts",
  "Personalised Gifts",
  "Gift Hampers",
  "Kids Return Gifts",
  "Cake Tins",
  "Trays",
  "Wooden Artefacts",
];
const esc = (v) =>
    String(v ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll('"', "&quot;"),
  money = (n) => "₹" + n.toLocaleString("en-IN"),
  icons = () => lucide.createIcons(),
  wa = (t) =>
    '<a class="cta whatsapp" target=_blank href="https://wa.me/919363310101?text=' +
    encodeURIComponent(t) +
    '">Continue on WhatsApp ↗</a>';
