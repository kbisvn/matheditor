(async () => {
  const fx = window.MTEF_FIX, out = {}, roots = [];
  for (const name of Object.keys(fx)) {
    const b = Uint8Array.from(atob(fx[name]), c => c.charCodeAt(0));
    try {
      const root = new KME.EquationRoot({fontSize: 22});
      const r = KME.MTEF.load(root, b);
      out[name] = { v: r.version, app: r.app, latex: KME.LatexExport.toLatex(root, { dialect: 'standard' }), warn: r.warnings };
      roots.push([name, root]);
    } catch (e) { out[name] = { err: String(e.stack || e).slice(0, 300) }; }
  }
  window.renderMany ? window.renderMany(roots) : (roots.length && window.render(roots[0][1]));
  return out;
})()
