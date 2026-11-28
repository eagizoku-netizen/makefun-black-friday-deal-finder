// TruePrice rendering and filtering: search, category, store, signal and
// minimum-discount filters plus sorting, all running on the local deal data.
// The page also reads its starting filters from the address bar (?q=, ?cat=,
// ?store=, ?signal=, ?min=, ?sort=) so a filtered view is a real state of
// the finder, not a staged picture.
import { DEALS, CHECKED_ON } from "./deals.js";
import { discountPercent, amountSaved, signalFor, money } from "./signals.js";

const grid = document.getElementById("dealGrid");
const countLine = document.getElementById("countLine");
const statDeals = document.getElementById("statDeals");
const statAvg = document.getElementById("statAvg");
const statBest = document.getElementById("statBest");
const statNewLow = document.getElementById("statNewLow");
const searchBox = document.getElementById("searchBox");
const categoryPick = document.getElementById("categoryPick");
const storePick = document.getElementById("storePick");
const signalPick = document.getElementById("signalPick");
const minPick = document.getElementById("minPick");
const sortPick = document.getElementById("sortPick");
const resetButton = document.getElementById("resetButton");
const checkedLine = document.getElementById("checkedLine");

function fillPicker(pick, values) {
  for (const value of values) {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = value;
    pick.appendChild(option);
  }
}

fillPicker(categoryPick, [...new Set(DEALS.map((d) => d.category))].sort());
fillPicker(storePick, [...new Set(DEALS.map((d) => d.store))].sort());

function readStateFromAddress() {
  const params = new URLSearchParams(window.location.search);
  return {
    q: params.get("q") || "",
    cat: params.get("cat") || "all",
    store: params.get("store") || "all",
    signal: params.get("signal") || "all",
    min: Number(params.get("min") || 0),
    sort: params.get("sort") || "discount",
  };
}

function applyStateToControls(state) {
  searchBox.value = state.q;
  categoryPick.value = state.cat;
  storePick.value = state.store;
  signalPick.value = state.signal;
  minPick.value = String(state.min);
  sortPick.value = state.sort;
}

function readStateFromControls() {
  return {
    q: searchBox.value.trim().toLowerCase(),
    cat: categoryPick.value,
    store: storePick.value,
    signal: signalPick.value,
    min: Number(minPick.value),
    sort: sortPick.value,
  };
}

function dealMatches(deal, state) {
  const pct = discountPercent(deal);
  const sig = signalFor(deal);
  if (state.q && !deal.name.toLowerCase().includes(state.q) && !deal.store.toLowerCase().includes(state.q)) return false;
  if (state.cat !== "all" && deal.category !== state.cat) return false;
  if (state.store !== "all" && deal.store !== state.store) return false;
  if (state.signal !== "all" && sig.key !== state.signal) return false;
  if (pct < state.min) return false;
  return true;
}

function sortDeals(list, sort) {
  const copy = [...list];
  if (sort === "discount") return copy.sort((a, b) => discountPercent(b) - discountPercent(a));
  if (sort === "saved") return copy.sort((a, b) => amountSaved(b) - amountSaved(a));
  if (sort === "price-low") return copy.sort((a, b) => a.sale - b.sale);
  if (sort === "price-high") return copy.sort((a, b) => b.sale - a.sale);
  return copy.sort((a, b) => a.name.localeCompare(b.name));
}

function dealCard(deal) {
  const pct = discountPercent(deal);
  const sig = signalFor(deal);
  const card = document.createElement("article");
  card.className = "card signal-" + sig.key;
  const also = (deal.alsoAt || [])
    .map((o) => o.store + " " + money(o.price))
    .join(" · ");
  card.innerHTML =
    '<div class="card-top"><span class="store">' + deal.store + '</span>' +
    '<span class="badge badge-' + sig.key + '">' + sig.label + '</span></div>' +
    '<h3>' + deal.name + '</h3>' +
    '<p class="category">' + deal.category + '</p>' +
    '<p class="prices"><span class="sale">' + money(deal.sale) + '</span>' +
    '<span class="usual">' + money(deal.usual) + '</span>' +
    '<span class="pct">-' + pct + '%</span></p>' +
    '<p class="saved">You save ' + money(amountSaved(deal)) + '</p>' +
    '<p class="evidence">' + sig.note + '</p>' +
    (also ? '<p class="also">Also at: ' + also + '</p>' : "") +
    '<p class="provenance">Price read at ' + deal.store + ' via ' + deal.source + ' · checked ' + CHECKED_ON + '</p>' +
    '<a class="store-link" href="' + deal.url + '" target="_blank" rel="noopener">View at ' + deal.store + ' &rarr;</a>';
  return card;
}

function render() {
  const state = readStateFromControls();
  const shown = sortDeals(DEALS.filter((d) => dealMatches(d, state)), state.sort);
  grid.replaceChildren(...shown.map(dealCard));
  const pcts = DEALS.map(discountPercent);
  const best = DEALS.reduce((top, d) => (discountPercent(d) > discountPercent(top) ? d : top), DEALS[0]);
  statDeals.textContent = DEALS.length;
  statAvg.textContent = Math.round(pcts.reduce((s, p) => s + p, 0) / pcts.length) + "%";
  statBest.textContent = "-" + discountPercent(best) + "%";
  statNewLow.textContent = DEALS.filter((d) => d.atl).length;
  countLine.textContent = shown.length === DEALS.length
    ? "Showing all " + shown.length + " deals"
    : "Showing " + shown.length + " of " + DEALS.length + " deals" +
      (state.q ? " matching “" + state.q + "”" : "") +
      (state.cat !== "all" ? " · " + state.cat : "") +
      (state.store !== "all" ? " · " + state.store : "") +
      (state.signal !== "all" ? " · " + signalPick.options[signalPick.selectedIndex].textContent : "") +
      (state.min > 0 ? " · " + state.min + "% or more off" : "");
  if (shown.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent = "No deals match those filters. Loosen the filters to see more.";
    grid.appendChild(empty);
  }
}

for (const control of [searchBox, categoryPick, storePick, signalPick, minPick, sortPick]) {
  control.addEventListener("input", render);
}
resetButton.addEventListener("click", () => {
  searchBox.value = "";
  categoryPick.value = "all";
  storePick.value = "all";
  signalPick.value = "all";
  minPick.value = "0";
  sortPick.value = "discount";
  render();
});

checkedLine.textContent = "All prices checked " + CHECKED_ON + " (JST) at the named store or in a deals source naming the store. Discounts are computed from the two printed prices.";
applyStateToControls(readStateFromAddress());
render();
