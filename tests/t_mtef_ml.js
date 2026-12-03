(() => {
  const out = {};
  for (const name of Object.keys(window.MTEF_FIX)) {
    const b = Uint8Array.from(atob(window.MTEF_FIX[name]), c => c.charCodeAt(0));
    const r = KME.MTEF.fromOle(b);
    out[name] = KME.MathTypeUI ? KME.MathTypeUI.toMathML(r.items) : (() => { const root = new KME.EquationRoot({fontSize: 20}); KME.LatexImport.loadItems(root, r.items); return KME.MathMLExport.toMathML(root, {display: false}); })();
  }
  return out;
})()
