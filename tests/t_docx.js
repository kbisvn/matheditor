(async () => {
  const b = Uint8Array.from(atob(window.DOCX_FIX), c => c.charCodeAt(0));
  const list = await KME.DocxMathType.scan(b);
  // compare JS inflater with DecompressionStream on document.xml
  const zip = KME.Zip.read(b);
  const a = await zip.get('word/document.xml');
  const saved = window.DecompressionStream; window.DecompressionStream = undefined;
  const c = await zip.get('word/document.xml');
  const ole1 = await zip.get(list[0].target);
  window.DecompressionStream = saved;
  const same = a.length === c.length && a.every((x, i) => x === c[i]);
  const roots = list.map(e => { const r = new KME.EquationRoot({fontSize: 22}); if (e.result) KME.LatexImport.loadItems(r, e.result.items); return [e.progId + ' #' + e.index, r]; });
  renderMany(roots);
  return { same, n: list.length, ole1len: ole1.length, items: list.map(e => ({ p: e.progId, t: e.target, err: e.error, latex: e.result && (() => { const r = new KME.EquationRoot({fontSize: 22}); KME.LatexImport.loadItems(r, e.result.items); return KME.LatexExport.toLatex(r, {dialect: 'standard'}); })() })) };
})()
