(() => {
 var cases = [
  '\\frac{a+b}{2}', 'x^2+y_i^3', '\\sqrt{b^2-4ac}+\\sqrt[3]{8}', '\\left(a+b\\right)^2=\\left\\{x\\right\\}',
  '\\sum_{k=1}^{n} k^2', '\\int_{0}^{1} f(x)\\,dx', '\\lim_{x\\to 0}\\frac{\\sin x}{x}=1', '\\begin{pmatrix}1&2\\\\3&4\\end{pmatrix}',
  '\\vec{AB}+\\overline{z}+\\hat{A}', 'A\\xrightarrow{t^\\circ}B', '\\underbrace{a+a+a}_{n}', '\\boxed{E=mc^2}',
  '\\begin{cases}x+y=1\\\\x-y=3\\end{cases}', '\\text{Diện tích } S=\\frac{1}{2}ah', '\\alpha+\\beta\\le\\pi,\\ \\forall x\\in\\mathbb{R}',
  // Office (ONLYOFFICE/Word) dialect
  '\\lim\\below{x\\rightarrow 0}{\\frac{\\sin{x}}{x}}', '\\rect{a+b}', '\\array{a=1\\\\b=2}', '\\sfrac{1}{2}', '\\sum_{k=1}^{n}{k^2}', '\\int_{0}^{1}{f(x)dx}',
  '\\left(\\begin{matrix}1&2\\\\3&4\\end{matrix}\\right)', 'x\\above{y}', '\\binom{n}{k}', '{n \\choose k}',
  'f\'(x)=2x', '\\Delta = b^2 - 4ac', '\\overrightarrow{OA}\\cdot\\overrightarrow{OB}=0', 'S_{\\triangle ABC}=\\dfrac{1}{2}a\\cdot h_a',
  '\\left|x-1\\right|\\ge 2', '\\log_2 8 = 3', '\\sin^2 x + \\cos^2 x = 1', 'x_{1,2}=\\frac{-b\\pm\\sqrt{\\Delta}}{2a}', '1,5+2,25=3,75',
  '\\iint_D f\\,dS', '\\left\\langle \\psi \\middle| \\phi \\right\\rangle', '\\begin{aligned} a&=1\\\\ b&=2 \\end{aligned}'
 ];
 var out=[];
 cases.forEach(function(L){
   var r = new KME.EquationRoot({fontSize: 28});
   try { KME.LatexImport.load(r, L); out.push({src:L, latex: KME.LatexExport.toLatex(r,{dialect:'standard'}), mathml: KME.MathMLExport.toMathML(r), name: L.slice(0,30)}); }
   catch(e) { out.push({src:L, error: String(e.stack).slice(0,500)}); }
 });
 var r = new KME.EquationRoot({fontSize: 28}); KME.LatexImport.load(r, cases[6]); render(r);
 return out;
})()
