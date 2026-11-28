// Truth signals for TruePrice: how to tell a real bargain from a routine sale.
// The discount always comes from the two printed prices, so the numbers on
// screen can never drift apart. A deal is a "New low" only when the source
// that printed the price called it an all-time low; everything else is
// graded by the size of the cut alone.
export function discountPercent(deal) {
  return Math.round((1 - deal.sale / deal.usual) * 100);
}

export function amountSaved(deal) {
  return deal.usual - deal.sale;
}

export function signalFor(deal) {
  const pct = discountPercent(deal);
  if (deal.atl) {
    return { key: "newlow", label: "New low", note: "Source calls this an all-time low" };
  }
  if (pct >= 30) {
    return { key: "strong", label: "Strong deal", note: pct + "% off — " + money(amountSaved(deal)) + " saved" };
  }
  if (pct >= 15) {
    return { key: "fair", label: "Fair deal", note: pct + "% off the usual price" };
  }
  return { key: "routine", label: "Routine sale", note: "Only " + pct + "% off — check the usual price" };
}

export function money(value) {
  return "$" + value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace(/\.00$/, "");
}
