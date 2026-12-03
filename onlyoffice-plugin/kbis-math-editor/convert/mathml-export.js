/*
 * KBIS Math Editor — model -> Presentation MathML.
 * This is the channel used to insert native, editable OMML equations into ONLYOFFICE
 * (ApiDocument.AddMathEquation(mathml, "mathml"), ONLYOFFICE >= 9.1) and to put
 * MathML on the clipboard. Mapping follows the structure types of the original engine.
 */
(function (KME) {
  'use strict';

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function el(tag, attrs, inner) {
    var a = '';
    if (attrs) Object.keys(attrs).forEach(function (k) { if (attrs[k] != null) a += ' ' + k + '="' + esc(attrs[k]) + '"'; });
    return '<' + tag + a + '>' + (inner == null ? '' : inner) + '</' + tag + '>';
  }
  // ONLYOFFICE 9.x (sdkjs word/Math/math-ml.js, handleGroupChr -> handleLimit) reads one extra
  // sibling after a <munder>/<mover> that becomes m:limLow/m:limUpp. We give it a sacrificial
  // empty <mrow/> to consume; accents (m:acc) and horizontal brackets (m:groupChr) need none.
  var HBRACK = /^<mo[^>]*>[\u23DC\u23DD\u23DE\u23DF\u23E0\u23E1\u23B4\u23B5\u00AF\u2581]<\/mo>$/;
  function needsPad(x, attrs) { return !(attrs && (attrs.accent || attrs.accentunder)) && !HBRACK.test(x); }
  function under(base, below, attrs) {
    return '<mrow>' + el('munder', attrs || null, base + below) + (needsPad(below, attrs) ? '<mrow></mrow>' : '') + '</mrow>';
  }
  function over(base, above, attrs) {
    return '<mrow>' + el('mover', attrs || null, base + above) + (needsPad(above, attrs) ? '<mrow></mrow>' : '') + '</mrow>';
  }
  function mrow(items) {
    if (!items.length) return '<mrow></mrow>';
    if (items.length === 1) return items[0];
    return '<mrow>' + items.join('') + '</mrow>';
  }
  var OPERATORS = /[+\-−=<>±∓×÷·⋅∗∘∙≤≥≠≈≡≅∼∝∈∉∋∌⊂⊃⊆⊇∩∪∧∨¬∀∃∄∴∵∷←-⇿‖|/\\()[\]{},;:!?′″‴⟨⟩⌈⌉⌊⌋…⋯⋮⋱∥⊥∠∣∤≪≫≦≧≮≯≰≱≺≻⊕⊗⊙⊢⊣⊤⊨⁡⁢⁣∑∏∐⋂⋃∫-∳°%]/;
  var LARGEOPS = /[∑∏∐⋂⋃∫-∳]/;
  function isDigit(ch) { return /[0-9]/.test(ch); }
  function isLetter(ch) { return /\p{L}/u.test(ch); }

  function variant(f, defaultItalic) {
    if (!f) return null;
    if (f.bold && f.italic) return 'bold-italic';
    if (f.bold) return 'bold';
    if (defaultItalic && !f.italic) return 'normal';
    if (!defaultItalic && f.italic) return 'italic';
    return null;
  }

  /** Tokenize a TextEquation into MathML atoms (array of strings) */
  function textAtoms(t, opt) {
    var s = t.text, out = [], i = 0;
    var functionNames = KME.FunctionNames.list;
    while (i < s.length) {
      var f = t.formats[i], ch = s[i], j;
      if (t.modes[i] === 'Text') {
        j = i; while (j < s.length && t.modes[j] === 'Text' && t.formats[j] === f) j++;
        out.push(el('mtext', { mathvariant: f.bold ? (f.italic ? 'bold-italic' : 'bold') : (f.italic ? 'italic' : null) }, esc(s.slice(i, j).replace(/ /g, ' '))));
        i = j; continue;
      }
      if (ch === ' ' || ch === ' ') { j = i; while (j < s.length && (s[j] === ' ' || s[j] === ' ') && t.modes[j] !== 'Text') j++; out.push(el('mspace', { width: (0.28 * (j - i)).toFixed(2) + 'em' }, '')); i = j; continue; }
      if (isDigit(ch) || (ch === '.' && isDigit(s[i + 1] || '') && i > 0 && isDigit(s[i - 1]))) {
        j = i; while (j < s.length && (isDigit(s[j]) || ((s[j] === '.' || s[j] === ',') && isDigit(s[j + 1] || '') && opt.decimalComma !== false && s[j] === '.')) && t.modes[j] !== 'Text' && t.formats[j] === f) j++;
        if (j === i) j = i + 1;
        out.push(withDeco(t, i, j, el('mn', { mathvariant: f.bold ? 'bold' : null }, esc(s.slice(i, j)))));
        i = j; continue;
      }
      if (isLetter(ch) && !/[∀-⋿]/.test(ch)) {
        // upright multi-letter run (function names like sin, log, lim)
        if (!f.italic) {
          j = i; while (j < s.length && isLetter(s[j]) && !t.formats[j].italic && t.modes[j] !== 'Text') j++;
          var word = s.slice(i, j);
          if (j - i > 1 && functionNames.indexOf(word) >= 0) {
            out.push(el('mi', { mathvariant: f.bold ? 'bold' : null }, esc(word)));
            out.push('<mo>&#x2061;</mo>');
            i = j; continue;
          }
          if (j - i > 1) { out.push(el('mi', { mathvariant: f.bold ? 'bold' : 'normal' }, esc(word))); i = j; continue; }
          out.push(withDeco(t, i, i + 1, el('mi', { mathvariant: f.bold ? 'bold' : 'normal' }, esc(ch))));
          i++; continue;
        }
        out.push(withDeco(t, i, i + 1, el('mi', { mathvariant: f.bold ? 'bold-italic' : null }, esc(ch))));
        i++; continue;
      }
      if (OPERATORS.test(ch) || /\p{S}|\p{P}/u.test(ch)) {
        var c2 = ch === '-' ? '−' : ch;
        var attrs = {};
        if (/[()[\]{}|⟨⟩⌈⌉⌊⌋‖]/.test(c2)) attrs.stretchy = 'false';
        if (LARGEOPS.test(c2)) attrs.largeop = 'true';
        if (f.bold) attrs.mathvariant = 'bold';
        out.push(withDeco(t, i, i + 1, el('mo', attrs, esc(c2))));
        i++; continue;
      }
      out.push(withDeco(t, i, i + 1, el('mi', { mathvariant: variant(f, isLetter(ch)) }, esc(ch))));
      i++;
    }
    return out;
  }
  // character decorations (Text/CharacterDecorationInfo) -> accents / scripts / enclosures
  var ACCENT_MAP = { '˙': '̇', '¨': '̈', 'ˆ': '̂', '^': '̂', '˜': '̃', '~': '̃', '¯': '̅', '‾': '̅', '˘': '̆', 'ˇ': '̌', '´': '́', '`': '̀', '→': '⃗', '←': '⃖', '↔': '⃡', '˚': '̊', '⇀': '⃑', '↼': '⃐' };
  // spacing accents -> combining marks (ONLYOFFICE turns <mover accent> + combining mark into m:acc)
  function toCombining(u) { if (/^[̀-ͯ⃐-⃿]$/.test(u)) return u; return ACCENT_MAP[u] || null; }
  function withDeco(t, a, b, base) {
    if (b - a !== 1) return base;
    var decos = t.decorations.filter(function (d) { return d.index === a; });
    var out = base;
    decos.forEach(function (d) {
      var u = d.unicode || '';
      switch (d.position) {
        case 'Top': {
          var cm = toCombining(u);
          out = cm ? over(out, el('mo', null, esc(cm)), { accent: 'true' }) : over(out, el('mo', null, esc(u)));
          break;
        }
        case 'Bottom': out = under(out, el('mo', null, esc(u))); break;
        case 'TopRight': out = el('msup', null, out + el('mo', null, esc(u))); break;
        case 'TopLeft': out = '<mrow>' + el('msup', null, '<mrow></mrow>' + el('mo', null, esc(u))) + out + '</mrow>'; break;
        case 'Over': // strike-through marks have no MathML form that ONLYOFFICE maps to OMML; keep the character
          if (KME.MathMLExport && KME.MathMLExport.warnings) KME.MathMLExport.warnings.push('strike'); break;
      }
    });
    return out;
  }

  // ---------- containers ----------
  function rcML(c, opt) {
    if (!c) return '<mrow></mrow>';
    var rows = c.childEquations;
    if (rows.length === 1) return mrow(rowAtoms(rows[0], opt));
    return el('mtable', { columnalign: 'left', displaystyle: 'true' }, rows.map(function (r) {
      return el('mtr', null, el('mtd', null, mrow(rowAtoms(r, opt))));
    }).join(''));
  }
  /** An EquationRow -> list of atoms; scripts attach to the previous/next atom */
  function rowAtoms(row, opt) {
    var atoms = [], pendingPre = null;
    row.childEquations.forEach(function (c) {
      var T = c.constructor.typeName;
      if (T === 'TextEquation') {
        var ta = textAtoms(c, opt);
        // a trailing function name applies to the next atom (structure) -> handled below
        if (pendingPre && ta.length) { ta[0] = prescript(pendingPre, ta[0], opt); pendingPre = null; }
        atoms = atoms.concat(ta);
        return;
      }
      if ((T === 'Sub' || T === 'Super' || T === 'SubAndSuper') && c.position === 'Left') { pendingPre = c; return; }
      if (T === 'Sub' || T === 'Super' || T === 'SubAndSuper') {
        var base = atoms.length ? atoms.pop() : '<mrow></mrow>';
        // attach to a function name run: sin^2 x -> msup(sin) + ApplyFunction
        if (base === '<mo>&#x2061;</mo>' && atoms.length) { base = atoms.pop(); }
        var s;
        if (T === 'Sub') s = el('msub', null, base + rcML(c.rowContainer, opt));
        else if (T === 'Super') s = el('msup', null, base + rcML(c.rowContainer, opt));
        else s = el('msubsup', null, base + rcML(c.subEquation, opt) + rcML(c.superEquation, opt));
        atoms.push(s);
        return;
      }
      var x = structML(c, opt);
      if (pendingPre) { x = prescript(pendingPre, x, opt); pendingPre = null; }
      if (x) atoms.push(x);
    });
    if (pendingPre) atoms.push(prescript(pendingPre, '<mrow></mrow>', opt));
    return groupFunctions(atoms);
  }
  /** [mi sin][mo ⁡][arg] -> one <mrow>; ONLYOFFICE only builds m:func from a trailing triple */
  function groupFunctions(atoms) {
    var out = [];
    for (var i = 0; i < atoms.length; i++) {
      var a = atoms[i];
      if (atoms[i + 1] === '<mo>&#x2061;</mo>') {
        var j = i + 2;
        while (j < atoms.length && /^<mspace/.test(atoms[j])) j++;
        if (j < atoms.length && atoms[j] !== '<mo>&#x2061;</mo>' && !/^<mo[ >]/.test(atoms[j])) {
          out.push('<mrow>' + a + '<mo>&#x2061;</mo>' + atoms[j] + '</mrow>');
          i = j; continue;
        }
        out.push(a); i++; continue; // drop a dangling function-application mark
      }
      if (a === '<mo>&#x2061;</mo>') continue;
      out.push(a);
    }
    return out;
  }
  // <mmultiscripts> is not read by ONLYOFFICE: emit an empty-based script before the base
  function prescript(s, base, opt) {
    var T = s.constructor.typeName, pre;
    if (T === 'Sub') pre = el('msub', null, '<mrow></mrow>' + rcML(s.rowContainer, opt));
    else if (T === 'Super') pre = el('msup', null, '<mrow></mrow>' + rcML(s.rowContainer, opt));
    else pre = el('msubsup', null, '<mrow></mrow>' + rcML(s.subEquation, opt) + rcML(s.superEquation, opt));
    return '<mrow>' + pre + base + '</mrow>';
  }
  var BR = {
    LeftRound: '(', RightRound: ')', LeftSquare: '[', RightSquare: ']', LeftCurly: '{', RightCurly: '}',
    LeftAngle: '⟨', RightAngle: '⟩', LeftBar: '|', RightBar: '|', LeftDoubleBar: '‖', RightDoubleBar: '‖',
    LeftFloor: '⌊', RightFloor: '⌋', LeftCeiling: '⌈', RightCeiling: '⌉', LeftSquareBar: '⟦', RightSquareBar: '⟧'
  };
  function fence(ch) { return el('mo', { fence: 'true', stretchy: 'true' }, esc(ch)); }
  function nary(ch, n) {
    var sign = el('mo', { largeop: 'true', movablelimits: 'false' }, esc(ch));
    return sign;
  }
  function structML(c, opt) {
    var T = c.constructor.typeName;
    switch (T) {
      case 'DivRegular':
        if (c.isSmall) return el('mstyle', { displaystyle: 'false', scriptlevel: '0' }, el('mfrac', null, rcML(c.topEquation, opt) + rcML(c.bottomEquation, opt)));
        return el('mfrac', c.barCount === 0 ? { linethickness: '0' } : null, rcML(c.topEquation, opt) + rcML(c.bottomEquation, opt));
      case 'DivSlanted': return el('mfrac', { bevelled: 'true' }, rcML(c.topEquation, opt) + rcML(c.bottomEquation, opt));
      case 'DivHorizontal': return '<mrow>' + rcML(c.topEquation, opt) + '<mo>/</mo>' + rcML(c.bottomEquation, opt) + '</mrow>';
      case 'DivMath': {
        // long division: ")" followed by the dividend with a bar (m:groupChr) above / below
        var dvd = c.divMathSign.isInverted ? under(rcML(c.insideEquation, opt), '<mo>\u2581</mo>') : over(rcML(c.insideEquation, opt), '<mo>\u00AF</mo>');
        var ins = '<mrow><mo stretchy="false">)</mo>' + dvd + '</mrow>';
        if (c.variant === 'WithTop') return over(ins, rcML(c.outerEquation, opt));
        if (c.variant === 'WithBottom') return under(ins, rcML(c.outerEquation, opt));
        return ins;
      }
      case 'DivTriangle': return '<mrow><mo stretchy="false">|</mo>' + under(rcML(c.insideEquation, opt), '<mo>\u2581</mo>') + '</mrow>';
      case 'SquareRoot': return el('msqrt', null, rcML(c.insideEquation, opt));
      case 'NRoot': return el('mroot', null, rcML(c.insideEquation, opt) + rcML(c.nthRootEquation, opt));
      case 'LeftRightBracket':
        return '<mrow>' + fence(BR[c.bracketSign.signType]) + rcML(c.insideEq, opt) + fence(BR[c.bracketSign2.signType]) + '</mrow>';
      case 'LeftBracket': return '<mrow>' + fence(BR[c.bracketSign.signType]) + rcML(c.insideEq, opt) + el('mo', { fence: 'true', stretchy: 'true' }, '') + '</mrow>';
      case 'RightBracket': return '<mrow>' + el('mo', { fence: 'true', stretchy: 'true' }, '') + rcML(c.insideEq, opt) + fence(BR[c.bracketSign.signType]) + '</mrow>';
      case 'DoubleArrowBarBracket':
        return '<mrow>' + fence('⟨') + rcML(c.leftEquation, opt) + el('mo', { stretchy: 'true', fence: 'true', separator: 'true' }, '|') + rcML(c.rightEquation, opt) + fence('⟩') + '</mrow>';
      case 'SignComposite': {
        // ONLYOFFICE builds m:nary from <munderover>/<msubsup> whose base is an n-ary operator;
        // movablelimits="true" selects limLoc=subSup. A missing limit is sent as an empty <mrow/>.
        var ch = KME.SIGN_CHARS[c.symbol], main = rcML(c.mainEquation, opt);
        var side = c.position === 'Sub' || c.position === 'SubAndSuper';
        var sign = el('mo', { largeop: 'true', movablelimits: side ? 'true' : 'false' }, esc(ch));
        var b = c.bottomEquation ? rcML(c.bottomEquation, opt) : '<mrow></mrow>', t = c.topEquation ? rcML(c.topEquation, opt) : '<mrow></mrow>', head;
        if (c.position === 'None') head = sign;
        else if (side) head = el('msubsup', null, sign + b + t);
        else head = el('munderover', null, sign + b + t);
        return '<mrow>' + head + main + '</mrow>';
      }
      case 'Composite': {
        var m = rcML(c.mainRowContainer, opt), tt = c.topRow ? rcML(c.topRow, opt) : null, bb = c.bottomRow ? rcML(c.bottomRow, opt) : null;
        switch (c.position) {
          case 'Bottom': return under(m, bb);
          case 'Top': return over(m, tt);
          case 'BottomAndTop': return '<mrow>' + el('munderover', null, m + bb + tt) + '</mrow>';
          case 'Sub': return el('msub', null, m + bb);
          case 'Super': return el('msup', null, m + tt);
          default: return el('msubsup', null, m + bb + tt);
        }
      }
      case 'Decorated': {
        var x = rcML(c.rowContainer, opt), top = c.decorationPosition === 'Top', dt = c.decorationType;
        // combining marks -> m:acc ; horizontal brackets -> m:groupChr ; others -> m:limUpp/limLow
        var accTop = { Tilde: '̃', Hat: '̂', DoubleBar: '̿', RightArrow: '⃗', LeftArrow: '⃖', DoubleArrow: '⃡', RightHarpoonUpBarb: '⃑', LeftHarpoonUpBarb: '⃐' }[dt];
        var grp = { Bar: top ? '¯' : '▁', Parenthesis: top ? '⏜' : '⏝', Tortoise: top ? '⏠' : '⏡' }[dt];
        if (/Cross|StrikeThrough/.test(dt)) { KME.MathMLExport.warnings.push('strike'); return x; }
        if (grp) return top ? over(x, el('mo', null, grp)) : under(x, el('mo', null, grp));
        if (top && accTop) return over(x, el('mo', null, accTop), { accent: 'true' });
        var sym = { Tilde: '~', Hat: '^', DoubleBar: '═', RightArrow: '→', LeftArrow: '←', DoubleArrow: '↔', RightHarpoonUpBarb: '⇀', LeftHarpoonUpBarb: '↼', RightHarpoonDownBarb: '⇁', LeftHarpoonDownBarb: '↽' }[dt] || '¯';
        return top ? over(x, el('mo', { stretchy: 'true' }, esc(sym))) : under(x, el('mo', { stretchy: 'true' }, esc(sym)));
      }
      case 'Arrow': {
        var chs = {
          LeftArrow: '←', RightArrow: '→', DoubleArrow: '↔', RightLeftArrow: '⇄',
          RightSmallLeftArrow: '⥂', SmallRightLeftArrow: '⥄', RightLeftHarpoon: '⇌',
          RightSmallLeftHarpoon: '⇌', SmallRightLeftHarpoon: '⇌'
        }[c.arrowType];
        var a = el('mo', { stretchy: 'true' }, esc(chs)), r1 = rcML(c.rowContainer1, opt);
        if (c.equationPosition === 'Top') return over(a, r1);
        if (c.equationPosition === 'Bottom') return under(a, r1);
        return '<mrow>' + el('munderover', null, a + rcML(c.rowContainer2, opt) + r1) + '</mrow>';
      }
      case 'HorizontalBracket': {
        var st = c.bracketSign.signType, tp = rcML(c.topEquation, opt), bt = rcML(c.bottomEquation, opt);
        var bch = { TopCurly: '⏞', BottomCurly: '⏟', TopSquare: '⎴', BottomSquare: '⎵' }[st];
        if (st === 'TopCurly' || st === 'TopSquare') return over(over(bt, el('mo', null, bch)), tp);
        return under(under(tp, el('mo', null, bch)), bt);
      }
      case 'Box': {
        var n2 = { All: 'box', LeftTop: 'left top', RightTop: 'right top', LeftBottom: 'left bottom', RightBottom: 'right bottom' }[c.boxType];
        return el('menclose', { notation: n2 }, rcML(c.insideEq, opt));
      }
      case 'MatrixEquation': {
        var rows = '';
        for (var i = 0; i < c.rows; i++) {
          var cells = '';
          for (var j = 0; j < c.columns; j++) cells += el('mtd', null, rcML(c.cell(i, j), opt));
          rows += el('mtr', null, cells);
        }
        return el('mtable', null, rows);
      }
    }
    return '';
  }

  /** Whole equation (all lines) as one <math> element */
  function toMathML(root, opt) {
    opt = opt || {};
    var c = root.container || root;
    var body = rcML(c, opt);
    if (!/^<mrow>/.test(body)) body = '<mrow>' + body + '</mrow>';
    return '<math xmlns="http://www.w3.org/1998/Math/MathML"' + (opt.display === false ? '' : ' display="block"') + '>' + body + '</math>';
  }
  /** One <math> per line of the root RowContainer */
  function linesToMathML(root, opt) {
    opt = opt || {};
    var c = root.container || root;
    return c.childEquations.map(function (r) {
      return '<math xmlns="http://www.w3.org/1998/Math/MathML"' + (opt.display === false ? '' : ' display="block"') + '><mrow>' + rowAtoms(r, opt).join('') + '</mrow></math>';
    });
  }

  KME.MathMLExport = { toMathML: toMathML, linesToMathML: linesToMathML, rowAtoms: rowAtoms, rcML: rcML, warnings: [] };
})(window.KME = window.KME || {});
