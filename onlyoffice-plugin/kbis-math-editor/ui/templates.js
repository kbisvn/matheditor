/*
 * KBIS Math Editor — MathType-style palettes.
 *  - SYMBOL_PALETTES: row 1 (relations, spaces, operators, arrows, logic, sets, calculus, Greek)
 *    Greek/arrows/symbols come from the original CharacterToolBar (KME.OriginalToolbars).
 *  - TEMPLATE_PALETTES: row 2, the original EquationToolBar panels with their icons.
 *  - TABS: the tabbed "small bar" (Algebra, Derivations, Statistics, Matrices, Sets, Trig,
 *    Geometry, Physics, Chemistry) — expressions written in LaTeX and built with LatexImport.
 */
(function (KME) {
  'use strict';
  var O = KME.OriginalToolbars;

  KME.SYMBOL_PALETTES = [
    { id: 'rel', label: '≤≠≈', title: 'Quan hệ', columns: 8, items: '< > ≤ ≥ ≠ ≈ ≡ ≅ ∼ ≃ ∝ ≪ ≫ ≮ ≯ ≰ ≱ ≦ ≧ ⩽ ⩾ ≺ ≻ ⊀ ⊁ ≲ ≳ ≐ ≙ ≜ ≢ ∥ ⊥ ∣ ∤ ⊢ ⊨ ∴ ∵'.split(' ') },
    { id: 'space', label: '‿ab·', title: 'Khoảng trắng và dấu chấm lửng', columns: 6, items: [' ', ' ', ' ', ' ', ' ', '…', '⋯', '⋮', '⋰', '⋱', '·', '′', '″', '‴'] },
    { id: 'op', label: '±•⊗', title: 'Toán tử', columns: 8, items: '+ − ± ∓ × ÷ · • ∘ ∗ ⊕ ⊖ ⊗ ⊘ ⊙ ∧ ∨ ¬ ∖ / ⁄ | ‖ ! % ‰ ° ′ √ ∛ ∜ ∁ ⋆ ⋅ ∆ ∇ ∎'.split(' ') },
    { id: 'arrows', label: '→⇔↓', title: 'Mũi tên', columns: O.character.arrowsButton.columns + 2, items: ['⟶', '⟵', '⟷', '⟹', '⟸', '⟺', '↦'].concat(O.character.arrowsButton.items) },
    { id: 'logic', label: '∴∀∃', title: 'Logic', columns: 8, items: '∀ ∃ ∄ ∴ ∵ ∷ ¬ ∧ ∨ ⊻ ⇒ ⇐ ⇔ ⟹ ⟺ ⊤ ⊥ ⊢ ⊨ ∎'.split(' ') },
    { id: 'sets', label: '∉∩⊂', title: 'Tập hợp', columns: 8, items: '∈ ∉ ∋ ∌ ⊂ ⊃ ⊆ ⊇ ⊄ ⊅ ⊊ ⊋ ∩ ∪ ∖ ∅ ℕ ℤ ℚ ℝ ℂ ℙ ⋂ ⋃ ∁ ℘'.split(' ') },
    { id: 'misc', label: '∂∞ℓ', title: 'Giải tích và ký hiệu khác', columns: 8, items: '∂ ∞ ℓ ∇ ∆ ℏ ℵ ℜ ℑ ℘ ° ∠ ∡ ∢ △ □ ○ ⊥ ∥ ≅ ∽ ℧ Å ℃ ℉ € $ £ ¥ © ® ™ § ¶'.split(' ') },
    { id: 'greekSmall', label: 'λωθ', title: 'Chữ Hy Lạp thường', columns: 8, items: O.character.greekSmallButton.items.concat(['ϑ', 'ϕ', 'ϖ', 'ϵ', 'ϰ', 'ϱ']) },
    { id: 'greekCapital', label: 'ΛΩΘ', title: 'Chữ Hy Lạp hoa', columns: 8, items: O.character.greekCapitalButton.items },
    { id: 'symbols', label: '×∑√', title: 'Ký hiệu (bản gốc Math-Editor)', columns: O.character.symbolsButton.columns + 4, items: O.character.symbolsButton.items }
  ];

  // Row 2 — original EquationToolBar panels, MathType order
  var T = O.equation;
  KME.TEMPLATE_PALETTES = [
    { id: 'brackets', icon: 'MathButtons/brackets.png', title: 'Ngoặc', panel: T.bracketsButton },
    { id: 'divroot', icon: 'MathButtons/divroot.png', title: 'Phân số và căn', panel: T.divAndRootsButton },
    { id: 'subsuper', icon: 'MathButtons/subsuper.png', title: 'Chỉ số trên/dưới', panel: T.subAndSuperButton },
    { id: 'sumproduct', icon: 'MathButtons/sumproduct.png', title: 'Tổng, tích, hợp, giao', panel: T.sumsProductsButton },
    { id: 'integrals', icon: 'MathButtons/integrals.png', title: 'Tích phân', panel: T.integralsButton },
    { id: 'decoratedEquation', icon: 'MathButtons/decoratedEquation.png', title: 'Gạch trên/dưới, mũi tên trên biểu thức', panel: T.decoratedEquationButton },
    { id: 'arrowEquation', icon: 'MathButtons/arrowEquation.png', title: 'Mũi tên có chữ', panel: T.arrowEquationButton },
    { id: 'composite', icon: 'MathButtons/composite.png', title: 'Giới hạn trên/dưới', panel: T.compositeButton },
    { id: 'decoratedCharacter', icon: 'MathButtons/decoratedCharacter.png', title: 'Dấu trên ký tự', panel: T.decoratedCharacterButton },
    { id: 'matrix', icon: 'MathButtons/matrix.png', title: 'Ma trận', panel: T.matrixButton },
    { id: 'boxes', icon: 'MathButtons/boxes.png', title: 'Khung', panel: T.boxButton }
  ];

  KME.TABS = [
    { id: 'algebra', title: 'Đại số', items: [
      'x^{2}', 'x_{1}', 'x_{1}^{2}', '\\frac{a}{b}', '\\sqrt{x}', '\\sqrt[n]{x}', '\\left|x\\right|', '\\left(x\\right)', '\\left[x\\right]', '\\left\\{x\\right\\}',
      '\\Delta=b^{2}-4ac', 'x_{1,2}=\\frac{-b\\pm\\sqrt{\\Delta}}{2a}', '\\left(a+b\\right)^{2}=a^{2}+2ab+b^{2}', '\\left(a-b\\right)^{2}=a^{2}-2ab+b^{2}',
      'a^{2}-b^{2}=\\left(a-b\\right)\\left(a+b\\right)', '\\left(a+b\\right)^{3}', 'a^{m}\\cdot a^{n}=a^{m+n}', '\\log_{a}b', '\\ln x', 'e^{x}',
      '\\begin{cases}x+y=a\\\\x-y=b\\end{cases}', '\\begin{cases}x\\ge 0\\\\x<1\\end{cases}', 'n!', '\\binom{n}{k}', '\\pm', '\\infty', '\\approx', '\\ne'] },
    { id: 'derivations', title: 'Đạo hàm – Tích phân', items: [
      "f'\\left(x\\right)", "f''\\left(x\\right)", '\\frac{dy}{dx}', '\\frac{d}{dx}', '\\frac{\\partial f}{\\partial x}', '\\frac{\\partial^{2}f}{\\partial x^{2}}',
      "\\left(u\\cdot v\\right)'=u'v+uv'", "\\left(\\frac{u}{v}\\right)'=\\frac{u'v-uv'}{v^{2}}", '\\lim_{x\\to a}f\\left(x\\right)', '\\lim_{x\\to+\\infty}', '\\lim_{n\\to+\\infty}u_{n}',
      '\\int f\\left(x\\right)dx', '\\int_{a}^{b}f\\left(x\\right)dx', '\\left.F\\left(x\\right)\\right|_{a}^{b}', '\\int_{a}^{b}f\\left(x\\right)dx=F\\left(b\\right)-F\\left(a\\right)',
      '\\iint_{D}f\\,dS', '\\oint_{C}', '\\sum_{n=1}^{\\infty}a_{n}', '\\prod_{i=1}^{n}', '\\nabla f', '\\Delta x', '\\dot{x}', '\\ddot{x}', 'e^{i\\pi}+1=0'] },
    { id: 'statistics', title: 'Thống kê – Xác suất', items: [
      '\\bar{x}=\\frac{1}{n}\\sum_{i=1}^{n}x_{i}', 's^{2}=\\frac{1}{n-1}\\sum_{i=1}^{n}\\left(x_{i}-\\bar{x}\\right)^{2}', '\\sigma=\\sqrt{s^{2}}', '\\mu', '\\sigma^{2}',
      'P\\left(A\\right)', 'P\\left(\\overline{A}\\right)=1-P\\left(A\\right)', 'P\\left(A|B\\right)=\\frac{P\\left(A\\cap B\\right)}{P\\left(B\\right)}', 'P\\left(A\\cup B\\right)=P\\left(A\\right)+P\\left(B\\right)-P\\left(A\\cap B\\right)',
      'C_{n}^{k}=\\frac{n!}{k!\\left(n-k\\right)!}', 'A_{n}^{k}=\\frac{n!}{\\left(n-k\\right)!}', 'P_{n}=n!', 'E\\left(X\\right)=\\sum_{i=1}^{n}x_{i}p_{i}', 'V\\left(X\\right)=E\\left(X^{2}\\right)-\\left[E\\left(X\\right)\\right]^{2}',
      'Z=\\frac{X-\\mu}{\\sigma}', '\\hat{p}', 'r_{xy}', '\\chi^{2}', 'M_{e}', 'M_{o}'] },
    { id: 'matrices', title: 'Ma trận', items: [
      '\\begin{pmatrix}a&b\\\\c&d\\end{pmatrix}', '\\begin{pmatrix}a&b&c\\\\d&e&f\\\\g&h&i\\end{pmatrix}', '\\begin{bmatrix}a&b\\\\c&d\\end{bmatrix}', '\\begin{vmatrix}a&b\\\\c&d\\end{vmatrix}',
      '\\begin{vmatrix}a&b&c\\\\d&e&f\\\\g&h&i\\end{vmatrix}', '\\begin{pmatrix}x\\\\y\\\\z\\end{pmatrix}', '\\begin{pmatrix}x&y&z\\end{pmatrix}', '\\begin{pmatrix}1&0\\\\0&1\\end{pmatrix}',
      '\\begin{pmatrix}a_{11}&\\cdots&a_{1n}\\\\\\vdots&\\ddots&\\vdots\\\\a_{m1}&\\cdots&a_{mn}\\end{pmatrix}', 'A^{-1}', 'A^{T}', '\\det A', '\\cdots', '\\vdots', '\\ddots'] },
    { id: 'sets', title: 'Tập hợp – Logic', items: [
      '\\mathbb{N}', '\\mathbb{N}^{*}', '\\mathbb{Z}', '\\mathbb{Q}', '\\mathbb{R}', '\\mathbb{C}', '\\in', '\\notin', '\\subset', '\\subseteq', '\\cup', '\\cap', '\\setminus', '\\emptyset',
      '\\left\\{x\\in\\mathbb{R}\\,|\\,x>0\\right\\}', '\\left[a;b\\right]', '\\left(a;b\\right)', '\\left[a;b\\right)', '\\left(a;b\\right]', '\\left(-\\infty;a\\right]', '\\left[a;+\\infty\\right)',
      '\\forall', '\\exists', '\\Rightarrow', '\\Leftrightarrow', '\\overline{A}', 'A\\times B'] },
    { id: 'trig', title: 'Lượng giác', items: [
      '\\sin x', '\\cos x', '\\tan x', '\\cot x', '\\sin^{2}x+\\cos^{2}x=1', '1+\\tan^{2}x=\\frac{1}{\\cos^{2}x}', '\\sin 2x=2\\sin x\\cos x', '\\cos 2x=\\cos^{2}x-\\sin^{2}x',
      '\\sin\\left(a+b\\right)=\\sin a\\cos b+\\cos a\\sin b', '\\cos\\left(a+b\\right)=\\cos a\\cos b-\\sin a\\sin b', '\\tan\\left(a+b\\right)=\\frac{\\tan a+\\tan b}{1-\\tan a\\tan b}',
      'x=\\alpha+k2\\pi', 'x=\\pi-\\alpha+k2\\pi', 'k\\in\\mathbb{Z}', '\\frac{\\pi}{2}', '\\frac{\\pi}{3}', '\\frac{\\pi}{4}', '\\frac{\\pi}{6}', '\\arcsin x', '\\arccos x', '\\arctan x', '^{\\circ}', '\\alpha', '\\theta'] },
    { id: 'geometry', title: 'Hình học', items: [
      '\\widehat{ABC}', '\\angle ABC', '\\triangle ABC', '\\overrightarrow{AB}', '\\vec{a}', '\\left|\\overrightarrow{AB}\\right|', '\\vec{a}\\cdot\\vec{b}=\\left|\\vec{a}\\right|\\cdot\\left|\\vec{b}\\right|\\cos\\alpha',
      'AB\\parallel CD', 'AB\\perp CD', '\\overline{AB}', '\\overparen{AB}', '\\triangle ABC\\backsim\\triangle DEF', '\\cong', 'S=\\frac{1}{2}ah', 'S=\\pi r^{2}', 'C=2\\pi r',
      'V=\\frac{1}{3}Bh', 'V=\\frac{4}{3}\\pi R^{3}', 'a^{2}=b^{2}+c^{2}-2bc\\cos A', '\\frac{a}{\\sin A}=\\frac{b}{\\sin B}=\\frac{c}{\\sin C}=2R',
      'd\\left(M,\\Delta\\right)=\\frac{\\left|ax_{0}+by_{0}+c\\right|}{\\sqrt{a^{2}+b^{2}}}', '\\left(x-a\\right)^{2}+\\left(y-b\\right)^{2}=R^{2}', '\\frac{x^{2}}{a^{2}}+\\frac{y^{2}}{b^{2}}=1'] },
    { id: 'physics', title: 'Vật lý', items: [
      'v=\\frac{s}{t}', 'a=\\frac{\\Delta v}{\\Delta t}', 'F=ma', '\\vec{F}=m\\vec{a}', 'P=mg', 'W=Fs\\cos\\alpha', '\\mathcal{P}=\\frac{A}{t}', 'W_{\\text{đ}}=\\frac{1}{2}mv^{2}', 'E=mc^{2}', 'p=mv',
      'I=\\frac{U}{R}', 'Q=I^{2}Rt', 'F=k\\frac{\\left|q_{1}q_{2}\\right|}{r^{2}}', 'x=A\\cos\\left(\\omega t+\\varphi\\right)', 'T=2\\pi\\sqrt{\\frac{l}{g}}', '\\omega=\\frac{2\\pi}{T}', '\\lambda=vT',
      'n_{1}\\sin i=n_{2}\\sin r', '\\Omega', '\\mu', '\\Delta t'] },
    { id: 'chemistry', title: 'Hoá học', items: [
      '\\text{H}_{2}\\text{O}', '\\text{CO}_{2}', '\\text{H}_{2}\\text{SO}_{4}', '\\text{NaOH}', '\\text{Fe}^{3+}', '\\text{SO}_{4}^{2-}', '\\text{2H}_{2}+\\text{O}_{2}\\xrightarrow{t^{\\circ}}\\text{2H}_{2}\\text{O}',
      '\\xrightarrow{t^{\\circ}}', '\\xrightarrow[\\text{xt}]{t^{\\circ}}', '\\rightleftharpoons', '\\uparrow', '\\downarrow', 'n=\\frac{m}{M}', 'C_{M}=\\frac{n}{V}', 'C\\%=\\frac{m_{\\text{ct}}}{m_{\\text{dd}}}\\cdot100\\%', 'pH=-\\log\\left[\\text{H}^{+}\\right]', 'V=22,4\\cdot n'] }
  ];
})(window.KME = window.KME || {});
