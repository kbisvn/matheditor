(() => {
 var ev = (k,s) => ({key:k, shiftKey:!!s, ctrlKey:false});
 var cases = {
  frac: r => { r.executeCommand('Division','DivRegular'); r.insertText('a+b'); r.handleKey(ev('ArrowDown')); r.insertText('2'); },
  power: r => { r.insertText('x'); r.executeCommand('Super','Right'); r.insertText('2'); r.handleKey(ev('ArrowRight')); r.insertText('+y'); r.executeCommand('SubAndSuper','Right'); r.insertText('i'); r.handleKey(ev('ArrowUp')); r.insertText('3'); },
  sqrt: r => { r.executeCommand('SquareRoot'); r.insertText('b'); r.executeCommand('Super','Right'); r.insertText('2'); r.handleKey(ev('ArrowRight')); r.insertText('-4ac'); r.handleKey(ev('ArrowRight')); r.insertText('+'); r.executeCommand('nRoot'); r.insertText('8'); r.handleKey(ev('ArrowLeft')); r.handleKey(ev('ArrowLeft')); r.insertText('3'); },
  brackets: r => { r.executeCommand('LeftRightBracket',['LeftRound','RightRound']); r.insertText('a+b'); r.handleKey(ev('ArrowRight')); r.executeCommand('Super','Right'); r.insertText('2'); r.handleKey(ev('ArrowRight')); r.insertText('='); r.executeCommand('LeftRightBracket',['LeftCurly','RightCurly']); r.insertText('x'); r.handleKey(ev('ArrowRight')); r.executeCommand('LeftRightBracket',['LeftBar','RightBar']); r.insertText('x'); },
  sum: r => { r.executeCommand('SignComposite',['BottomAndTop','Sum']); r.insertText('k=1'); r.handleKey(ev('Tab')); r.insertText('n'); r.handleKey(ev('Tab')); r.insertText('k'); r.executeCommand('Super','Right'); r.insertText('2'); },
  integral: r => { r.executeCommand('SignComposite',['SubAndSuper','Integral']); r.insertText('0'); r.handleKey(ev('Tab')); r.insertText('1'); r.handleKey(ev('Tab')); r.insertText('f(x)dx'); },
  lim: r => { r.executeCommand('Composite','Bottom'); r.insertText('lim'); r.handleKey(ev('ArrowDown')); r.insertText('x→0'); r.handleKey(ev('ArrowRight')); r.handleKey(ev('ArrowRight')); r.executeCommand('Division','DivRegular'); r.insertText('sin x'); r.handleKey(ev('ArrowDown')); r.insertText('x'); },
  matrix: r => { r.executeCommand('LeftRightBracket',['LeftRound','RightRound']); r.executeCommand('Matrix',[2,2]); r.insertText('1'); r.handleKey(ev('Tab')); r.insertText('2'); r.handleKey(ev('Tab')); r.insertText('3');r.handleKey(ev('Tab')); r.insertText('4'); },
  vec: r => { r.executeCommand('Decorated',['RightArrow','Top']); r.insertText('AB'); r.handleKey(ev('ArrowRight')); r.insertText('+'); r.executeCommand('Decorated',['Bar','Top']); r.insertText('z'); r.handleKey(ev('ArrowRight')); r.insertText('+'); r.executeCommand('Decorated',['Hat','Top']); r.insertText('A'); },
  arrow: r => { r.insertText('A'); r.executeCommand('Arrow',['RightArrow','Top']); r.insertText('t°'); r.handleKey(ev('ArrowRight')); r.insertText('B'); },
  brace: r => { r.executeCommand('BottomBracket','BottomCurly'); r.insertText('a+a+a'); r.handleKey(ev('ArrowDown')); r.insertText('n'); },
  box: r => { r.executeCommand('Box','All'); r.insertText('E=mc'); r.executeCommand('Super','Right'); r.insertText('2'); },
  cases: r => { r.executeCommand('LeftBracket','LeftCurly'); r.insertText('x+y=1'); r.handleKey(ev('Enter')); r.insertText('x-y=3'); },
  vietnamese: r => { r.applyFormat('mode','Text'); r.insertText('Diện tích '); r.applyFormat('mode','Math'); r.insertText('S='); r.executeCommand('Division','DivRegular'); r.insertText('1'); r.handleKey(ev('ArrowDown')); r.insertText('2'); r.handleKey(ev('ArrowRight')); r.insertText('ah'); },
  multiline: r => { r.insertText('a=1'); r.handleKey(ev('Enter')); r.insertText('b=2'); },
  greek: r => { r.insertText('α+β≤π, ∀x∈ℝ'); },
  sumsub: r => { r.executeCommand('SignComposite',['Sub','Sum']); r.insertText('i'); r.handleKey(ev('Tab')); r.insertText('a'); r.executeCommand('Sub','Right'); r.insertText('i'); },
  intbottom: r => { r.executeCommand('SignComposite',['Bottom','DoubleIntegral']); r.insertText('D'); r.handleKey(ev('Tab')); r.insertText('f dS'); },
  prescript: r => { r.executeCommand('SubAndSuper','Left'); r.insertText('n'); r.handleKey(ev('ArrowUp')); r.insertText('k'); r.handleKey(ev('ArrowRight')); r.insertText('C'); },
  characc: r => { r.insertText('x'); r.executeCommand('DecoratedCharacter',['Unicode','Top','\u02D9']); r.insertText('+v'); r.executeCommand('DecoratedCharacter',['Unicode','Top','\u2192']); r.insertText('+f'); r.executeCommand('DecoratedCharacter',['Unicode','TopRight','\u2032']); },
  longdiv: r => { r.insertText('5'); r.executeCommand('Division','DivMathWithTop'); r.insertText('25'); r.handleKey(ev('ArrowDown')); r.insertText('125'); },
  braket: r => { r.executeCommand('DoubleArrowBarBracket'); r.insertText('\u03C8'); r.handleKey(ev('Tab')); r.insertText('\u03C6'); },
  sinsq: r => { r.insertText('sin'); r.executeCommand('Super','Right'); r.insertText('2'); r.handleKey(ev('ArrowRight')); r.insertText('x+log'); r.executeCommand('Sub','Right'); r.insertText('2'); r.handleKey(ev('ArrowRight')); r.insertText('8+sin'); r.executeCommand('LeftRightBracket',['LeftRound','RightRound']); r.insertText('x+y'); },
  rightonly: r => { r.executeCommand('RightBracket','RightSquare'); r.insertText('a;b'); },
  bar: r => { r.executeCommand('Decorated',['Bar','Top']); r.insertText('AB'); r.handleKey(ev('ArrowRight')); r.insertText('+'); r.executeCommand('Decorated',['Parenthesis','Top']); r.insertText('AB'); },
  slanted: r => { r.executeCommand('Division','DivSlanted'); r.insertText('1'); r.handleKey(ev('Tab')); r.insertText('2'); },
 };
 var out = [];
 Object.keys(cases).forEach(name => {
   var r = new KME.EquationRoot({fontSize: 28});
   try { cases[name](r); r.layout(); out.push({name, mathml: KME.MathMLExport.toMathML(r), latex: KME.LatexExport.toLatex(r,{dialect:'standard'}), orig: KME.LatexExport.toLatex(r,{dialect:'original'}), json: r.serialize()}); }
   catch(e) { out.push({name, error: String(e.stack)}); }
   if (name==='lim') window._r = r;
 });
 render(window._r);
 return out;
})()
