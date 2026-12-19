const byId = (id) => document.getElementById(id);
const menu = byId("toggle");
const nav = byId("nav");
function toggleMenu(open) {
  menu.setAttribute("aria-expanded", String(open));
  menu.querySelector("use").setAttribute("href", open ? "#close" : "#menu");
  nav.classList.toggle("open", open);
}
menu.addEventListener("click", () =>
  toggleMenu(!nav.classList.contains("open")),
);
document.addEventListener("click", (event) => {
  if (!menu.contains(event.target)) toggleMenu(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && nav.classList.contains("open")) {
    toggleMenu(false);
    menu.focus();
  }
});
function openQuestion() {
  const question = byId(location.hash.slice(1));
  if (question?.matches("#faq details")) question.open = true;
}
window.addEventListener("hashchange", openQuestion);
document.querySelectorAll('a[href^="#"]').forEach((link) => {
  const question = byId(link.hash.slice(1));
  if (question?.matches("#faq details"))
    link.addEventListener("click", () => {
      question.open = true;
    });
});
openQuestion();

const rail = byId("products");
const back = byId("prev");
const forward = byId("next");
function slide(direction) {
  if (rail.children.length < 2) return;
  const end = rail.scrollWidth - rail.clientWidth;
  const step = rail.children[1].offsetLeft - rail.children[0].offsetLeft;
  let left = rail.scrollLeft + direction * step;
  if (direction > 0 && rail.scrollLeft >= end - 2) left = 0;
  if (direction < 0 && rail.scrollLeft <= 2) left = end;
  rail.scrollTo({
    left,
    behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "instant"
      : "smooth",
  });
}
back.onclick = () => slide(-1);
forward.onclick = () => slide(1);
function sizeControls() {
  for (const btn of [back, forward])
    btn.style.display = rail.scrollWidth > rail.clientWidth + 1 ? "" : "none";
}
new ResizeObserver(sizeControls).observe(rail);
const shopUrl = "https://shop.recytech.me";
const money = new Intl.NumberFormat("fr-CH", { maximumFractionDigits: 2 });
const fallbackImage = "/images/brand/logo-paper.svg";
const productTemplate = byId("product-card");
const status = byId("sync");
const deal = byId("deal");

function safeShopUrl(value) {
  if (typeof value !== "string" || !value.trim()) return null;
  try {
    const url = new URL(value, shopUrl + "/");
    if (
      url.origin !== shopUrl ||
      url.protocol !== "https:" ||
      url.username ||
      url.password
    )
      return null;
    return url.href;
  } catch {
    return null;
  }
}

function normalizeProduct(product) {
  if (
    !product ||
    typeof product !== "object" ||
    product.status !== "publish" ||
    product.stock_status !== "instock"
  )
    return null;
  const price = Number(product.price);
  const url = safeShopUrl(product.permalink);
  if (
    !url ||
    !Number.isFinite(price) ||
    price <= 0 ||
    typeof product.name !== "string" ||
    !product.name.trim()
  )
    return null;
  const categories = Array.isArray(product.categories)
    ? product.categories
        .map((category) => category?.name)
        .filter((name) => typeof name === "string")
    : [];
  const images = Array.isArray(product.images) ? product.images : [];
  return {
    name: product.name.trim(),
    price,
    url,
    category: categories[0] || "Matériel",
    isComputer: categories.some((name) =>
      /ordinateur|laptop|portable/i.test(name),
    ),
    startingPrice: Number(product.price_range?.max_price) > price,
    image:
      images.map((image) => safeShopUrl(image?.src)).find(Boolean) ||
      fallbackImage,
  };
}

function createProductCard(product) {
  const card = productTemplate.content.firstElementChild.cloneNode(true);
  card.href = product.url;
  card.querySelector(".category").textContent = product.category;
  card.querySelector("h3").textContent = product.name;
  card.querySelector(".price").textContent =
    (product.startingPrice ? "Dès " : "") +
    money.format(product.price) +
    " CHF";
  const image = card.querySelector("img");
  image.src = product.image;
  image.addEventListener(
    "error",
    () => {
      image.src = fallbackImage;
    },
    { once: true },
  );
  return card;
}

function showShopLink(message) {
  const link = document.createElement("a");
  link.className = "link";
  link.href = shopUrl + "/";
  link.textContent = "Voir les produits dans la boutique ↗";
  status.replaceChildren(document.createTextNode(message + " "), link);
}

function updateDeal(products) {
  const cheapest = products
    .filter((product) => product.isComputer)
    .reduce(
      (current, product) =>
        !current || product.price < current.price ? product : current,
      null,
    );
  deal.hidden = !cheapest;
  if (!cheapest) return;
  deal.href = cheapest.url;
  const formatted = money.format(cheapest.price);
  const price = deal.querySelector("b");
  price.textContent = formatted;
  price.style.fontSize =
    formatted.length >= 3 ? 6.1 / formatted.length + "em" : "";
  deal.setAttribute("aria-label", "Voir le PC dès " + formatted + " CHF");
}

async function loadProducts() {
  try {
    const response = await fetch(shopUrl + "/api/products", {
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok)
      throw new Error("Product API returned " + response.status);
    const data = await response.json();
    if (!Array.isArray(data))
      throw new Error("Unexpected product API response");
    const products = data.map(normalizeProduct).filter(Boolean);
    rail.replaceChildren(...products.map(createProductCard));
    updateDeal(products);
    if (products.length) status.replaceChildren();
    else showShopLink("Aucun produit disponible pour le moment.");
  } catch {
    rail.replaceChildren();
    deal.hidden = true;
    showShopLink("Le catalogue ne peut pas être chargé pour le moment.");
  } finally {
    rail.setAttribute("aria-busy", "false");
    sizeControls();
  }
}
sizeControls();
loadProducts();
