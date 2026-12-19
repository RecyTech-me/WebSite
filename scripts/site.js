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
const money = new Intl.NumberFormat("fr-CH", { maximumFractionDigits: 2 });
async function refresh() {
  try {
    const response = await fetch("https://shop.recytech.me/api/products", {
      signal: AbortSignal.timeout(5500),
    });
    if (!response.ok) throw Error();
    const data = await response.json();
    if (
      !Array.isArray(data) ||
      data.some((p) => !p.slug || !p.status || !p.stock_status)
    )
      throw Error();
    const available = data.filter(
      (p) =>
        p.status === "publish" &&
        p.stock_status === "instock" &&
        Number(p.price) > 0,
    );
    let pc;
    for (const card of Array.from(rail.children)) {
      const current = available.find((p) => p.slug === card.dataset.slug);
      if (!current) {
        card.remove();
        continue;
      }
      const multi =
        Number(current.price_range?.max_price) > Number(current.price);
      card.querySelector(".price").textContent =
        (multi ? "Dès " : "") + money.format(current.price) + " CHF";
      if (
        card.dataset.slug.startsWith("dell-latitude") ||
        card.dataset.slug.startsWith("dell-optiplex")
      ) {
        if (!pc || Number(current.price) < pc.price)
          pc = { url: card.href, price: Number(current.price) };
      }
    }
    if (pc) {
      byId("deal").href = pc.url;
      const formatted = money.format(pc.price);
      const priceText = byId("deal").querySelector("b");
      priceText.textContent = formatted;
      if (formatted.length >= 3)
        priceText.style.fontSize = 6.1 / formatted.length + "em";
      byId("deal").setAttribute(
        "aria-label",
        "Voir le PC dès " + money.format(pc.price) + " CHF",
      );
    } else {
      byId("deal").remove();
    }
    byId("sync").textContent = "";
    if (!rail.children.length)
      byId("sync").innerHTML =
        '<a class="link" href="https://shop.recytech.me/">Consulter la boutique ↗</a>';
    sizeControls();
  } catch {
    // Keep the dated selection available when the API is unreachable.
  }
}
refresh();
