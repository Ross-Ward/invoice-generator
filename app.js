/* FOUNDRY-BUILT · Invoice / Receipt Generator — Foundry Tools (web). Uses PdfCore.
   Line items, tax, totals → a clean PDF invoice. All computed and rendered locally. */
(function () {
  "use strict";
  const { el, download } = RW;
  const app = document.getElementById("app");
  let items = [{ desc: "Design work", qty: 10, price: 75 }, { desc: "Hosting (monthly)", qty: 1, price: 20 }];

  function render() {
    app.replaceChildren(el("div.rw-card", null,
      el("div.rw-grid.cols-2", null,
        area("From (your details)", "from", "Foundry Tools\nRoss Ward\nrossward1337@gmail.com"),
        area("Bill to", "to", "Acme Corp\n123 Main St")),
      el("div.rw-grid.cols-2", null,
        field("Invoice #", "num", "INV-001"), field("Date", "date", new Date().toISOString().slice(0, 10))),
      el("div.rw-grid.cols-2", null,
        field("Currency symbol", "cur", "$"), field("Tax %", "tax", "0")),
      el("label.rw-label", { style: { marginTop: ".5rem" } }, "Line items"),
      el("div", { id: "items" }),
      el("button.rw-btn.ghost", { onclick: () => { items.push({ desc: "", qty: 1, price: 0 }); renderItems(); } }, "+ Add item"),
      el("div", { id: "totals", style: { textAlign: "right", marginTop: ".6rem" } }),
      el("div.rw-row", { style: { marginTop: ".6rem" } }, el("button.rw-btn", { onclick: build }, "Download PDF"))));
    document.getElementById("rw-year").textContent = new Date().getFullYear();
    ["tax", "cur"].forEach(id => document.getElementById(id).addEventListener("input", totals));
    renderItems();
  }
  function field(l, id, v) { return el("div.rw-field", { style: { margin: ".3rem 0" } }, el("label.rw-label", null, l), el("input", { id, type: "text", value: v })); }
  function area(l, id, v) { return el("div.rw-field", { style: { margin: ".3rem 0" } }, el("label.rw-label", null, l), el("textarea", { id, style: { minHeight: "70px" } }, v)); }
  const g = id => document.getElementById(id).value;

  function renderItems() {
    document.getElementById("items").replaceChildren(...items.map((it, i) => el("div.rw-row", { style: { marginBottom: ".3rem" } },
      el("input", { type: "text", value: it.desc, placeholder: "Description", style: { flex: "2" }, oninput: e => { items[i].desc = e.target.value; } }),
      el("input", { type: "number", value: it.qty, placeholder: "Qty", style: { maxWidth: "80px" }, oninput: e => { items[i].qty = +e.target.value; totals(); } }),
      el("input", { type: "number", value: it.price, placeholder: "Price", style: { maxWidth: "100px" }, oninput: e => { items[i].price = +e.target.value; totals(); } }),
      el("button.rw-btn.ghost", { onclick: () => { items.splice(i, 1); renderItems(); totals(); } }, "✕"))));
    totals();
  }
  function calc() { const sub = items.reduce((a, it) => a + (it.qty || 0) * (it.price || 0), 0); const tax = sub * (+g("tax") || 0) / 100; return { sub, tax, total: sub + tax }; }
  function totals() { const c = calc(), s = g("cur") || "$"; document.getElementById("totals").innerHTML = `Subtotal: <b>${s}${c.sub.toFixed(2)}</b> · Tax: <b>${s}${c.tax.toFixed(2)}</b> · <span style="font-size:1.15rem">Total: <b>${s}${c.total.toFixed(2)}</b></span>`; }

  function build() {
    const doc = PdfCore.create(); const [pw] = PdfCore.A4; const M = 50; let y = M;
    const accent = [0.78, 0.2, 0.12], grey = [0.4, 0.4, 0.4], s = g("cur") || "$";
    doc.text(M, y, "INVOICE", { size: 28, font: "Helvetica-Bold", color: accent });
    doc.text(pw - M - doc.widthOfText("# " + g("num"), 11), y + 6, "# " + g("num"), { size: 11 });
    doc.text(pw - M - doc.widthOfText(g("date"), 10), y + 22, g("date"), { size: 10, color: grey });
    y += 50;
    g("from").split("\n").forEach((l, i) => doc.text(M, y + i * 13, l, { size: 10, font: i === 0 ? "Helvetica-Bold" : "Helvetica" }));
    const toLines = g("to").split("\n");
    doc.text(pw / 2, y - 13, "BILL TO", { size: 9, color: grey });
    toLines.forEach((l, i) => doc.text(pw / 2, y + i * 13, l, { size: 10, font: i === 0 ? "Helvetica-Bold" : "Helvetica" }));
    y += Math.max(g("from").split("\n").length, toLines.length) * 13 + 20;

    // table header
    doc.rect(M, y, pw - M * 2, 22, { fill: accent });
    doc.text(M + 6, y + 7, "Description", { size: 10, font: "Helvetica-Bold", color: [1, 1, 1] });
    doc.text(pw - M - 220, y + 7, "Qty", { size: 10, font: "Helvetica-Bold", color: [1, 1, 1] });
    doc.text(pw - M - 150, y + 7, "Price", { size: 10, font: "Helvetica-Bold", color: [1, 1, 1] });
    doc.text(pw - M - 70, y + 7, "Amount", { size: 10, font: "Helvetica-Bold", color: [1, 1, 1] });
    y += 22;
    items.forEach((it, idx) => {
      if (idx % 2) doc.rect(M, y, pw - M * 2, 20, { fill: [0.96, 0.95, 0.93] });
      const amt = (it.qty || 0) * (it.price || 0);
      doc.text(M + 6, y + 6, it.desc || "", { size: 10 });
      doc.text(pw - M - 220, y + 6, String(it.qty || 0), { size: 10 });
      doc.text(pw - M - 150, y + 6, s + (it.price || 0).toFixed(2), { size: 10 });
      doc.text(pw - M - 70, y + 6, s + amt.toFixed(2), { size: 10 });
      y += 20;
    });
    y += 10;
    const c = calc();
    const right = (label, val, bold) => { doc.text(pw - M - 200, y, label, { size: 10, font: bold ? "Helvetica-Bold" : "Helvetica" }); doc.text(pw - M - 70, y, s + val.toFixed(2), { size: bold ? 12 : 10, font: bold ? "Helvetica-Bold" : "Helvetica", color: bold ? accent : [0, 0, 0] }); y += 16; };
    right("Subtotal", c.sub); right(`Tax (${g("tax") || 0}%)`, c.tax); right("TOTAL", c.total, true);
    download(new Blob([doc.save()], { type: "application/pdf" }), (g("num") || "invoice") + ".pdf");
  }
  render();
})();
