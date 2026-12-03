/*
 * KBIS Math Editor — MathType-like window (port of Views/MainWindow.axaml + toolbars).
 */
(function (KME) {
  'use strict';

  var I18N = {
    vi: {
      undo: 'Hoàn tác (Ctrl+Z)', redo: 'Làm lại (Ctrl+Y)', cut: 'Cắt', copy: 'Sao chép', paste: 'Dán', clear: 'Xoá hết',
      style: 'Kiểu', math: 'Toán', text: 'Văn bản', bold: 'Đậm (Ctrl+B)', italic: 'Nghiêng', zoom: 'Thu phóng',
      latex: 'LaTeX', apply: 'Áp dụng', copyLatex: 'Chép LaTeX', copyMathML: 'Chép MathML', matrixTitle: 'Ma trận tuỳ chọn',
      rows: 'Số hàng', cols: 'Số cột', ok: 'Đồng ý', cancel: 'Huỷ', unicode: 'Ký tự Unicode (mã hex)', insert: 'Chèn',
      editing: 'Đang sửa công thức có sẵn trong tài liệu.', newInstead: 'Tạo công thức mới', found: 'Đoạn văn có công thức:', editThis: 'Sửa',
      latexError: 'Không đọc được LaTeX: ', copied: 'Đã chép vào bộ nhớ tạm.', eachLine: 'Mỗi dòng một công thức', mathtype: 'Đọc MathType (.docx)…',
      help: 'Trợ giúp', helpText: 'Gõ trực tiếp; Tab/Shift+Tab chuyển ô; Ctrl+F phân số, Ctrl+R căn, Ctrl+H mũ, Ctrl+L chỉ số dưới, Ctrl+J cả hai, Ctrl+9 ngoặc tròn, Ctrl+[ ngoặc vuông, Ctrl+Shift+E chế độ văn bản, Ctrl+Shift+= chế độ toán.',
      size: 'Cỡ', empty: '(trống)'
    },
    en: {
      undo: 'Undo (Ctrl+Z)', redo: 'Redo (Ctrl+Y)', cut: 'Cut', copy: 'Copy', paste: 'Paste', clear: 'Clear',
      style: 'Style', math: 'Math', text: 'Text', bold: 'Bold (Ctrl+B)', italic: 'Italic', zoom: 'Zoom',
      latex: 'LaTeX', apply: 'Apply', copyLatex: 'Copy LaTeX', copyMathML: 'Copy MathML', matrixTitle: 'Custom matrix',
      rows: 'Rows', cols: 'Columns', ok: 'OK', cancel: 'Cancel', unicode: 'Unicode character (hex)', insert: 'Insert',
      editing: 'Editing an equation from the document.', newInstead: 'New equation instead', found: 'Equations in this paragraph:', editThis: 'Edit',
      latexError: 'Cannot read LaTeX: ', copied: 'Copied to clipboard.', eachLine: 'One equation per line', mathtype: 'Read MathType (.docx)…',
      help: 'Help', helpText: 'Type directly; Tab/Shift+Tab move between slots; Ctrl+F fraction, Ctrl+R root, Ctrl+H superscript, Ctrl+L subscript, Ctrl+J both, Ctrl+9 parentheses, Ctrl+[ brackets, Ctrl+Shift+E text style, Ctrl+Shift+= math style.',
      size: 'Size', empty: '(empty)'
    }
  };

  function h(tag, attrs, children) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'class') e.className = attrs[k];
      else if (k === 'text') e.textContent = attrs[k];
      else if (k.indexOf('on') === 0) e.addEventListener(k.slice(2), attrs[k]);
      else e.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }

  function App(rootEl, opts) {
    opts = opts || {};
    this.el = rootEl;
    this.lang = (opts.lang || 'vi').slice(0, 2) === 'vi' ? 'vi' : 'en';
    this.t = I18N[this.lang];
    this.iconBase = opts.iconBase || 'resources/icons/';
    this.build();
  }
  App.prototype.build = function () {
    var self = this, t = this.t;
    this.el.innerHTML = '';
    this.el.classList.add('kme-app');
    // ---------------------------------------------------------------- command bar
    this.styleSel = h('select', { title: t.style, onchange: function () { self.editor.root.applyFormat('mode', self.styleSel.value); self.editor.focus(); } },
      [h('option', { value: 'Math', text: t.math }), h('option', { value: 'Text', text: t.text })]);
    this.zoomSel = h('select', { title: t.zoom, onchange: function () { self.editor.setZoom(parseFloat(self.zoomSel.value)); self.editor.focus(); } },
      ['0.75', '1', '1.25', '1.5', '2', '3'].map(function (z) { var o = h('option', { value: z, text: Math.round(z * 100) + '%' }); if (z === '1.25') o.selected = true; return o; }));
    function btn(label, title, fn, cls) { return h('button', { class: 'kme-cmd ' + (cls || ''), title: title, type: 'button', onmousedown: function (e) { e.preventDefault(); }, onclick: function () { fn(); self.editor.focus(); } }, [label]); }
    this.boldBtn = btn('B', t.bold, function () { self.editor.root.applyFormat('bold', !self.editor.root.currentFormat().bold); self.syncFormat(); }, 'kme-bold');
    this.italicBtn = btn('I', t.italic, function () { self.editor.root.applyFormat('italic', !self.editor.root.currentFormat().italic); self.syncFormat(); }, 'kme-italic');
    var cmdbar = h('div', { class: 'kme-cmdbar' }, [
      btn('↶', t.undo, function () { self.editor.root.undo(); }), btn('↷', t.redo, function () { self.editor.root.redo(); }),
      h('span', { class: 'kme-sep' }),
      btn('✂', t.cut, function () { document.execCommand('cut'); }), btn('⎘', t.copy, function () { document.execCommand('copy'); }),
      btn('⎙', t.paste, function () { self.pasteFromClipboard(); }), btn('✕', t.clear, function () { self.editor.root.pushUndo(); self.editor.root.reset(); self.editor.root.onChange(); }),
      h('span', { class: 'kme-sep' }), h('label', { class: 'kme-lbl', text: t.style }), this.styleSel, this.boldBtn, this.italicBtn,
      h('span', { class: 'kme-sep' }), h('label', { class: 'kme-lbl', text: t.zoom }), this.zoomSel,
      h('span', { class: 'kme-sep' }),
      btn('U+', t.unicode, function () { self.unicodeDialog(); }),
      h('span', { class: 'kme-grow' }),
      this.mtBtn = btn('MathType', t.mathtype, function () { self.mathTypeImport(); }, 'kme-mt'),
      btn('?', t.help, function () { self.toast(t.helpText, 9000); })
    ]);
    // ---------------------------------------------------------------- palettes rows
    var row1 = h('div', { class: 'kme-row kme-row-symbols' });
    KME.SYMBOL_PALETTES.forEach(function (p) {
      var b = h('button', { class: 'kme-pal kme-pal-sym', title: p.title, type: 'button', onmousedown: function (e) { e.preventDefault(); } }, [h('span', { text: p.label }), h('i', { class: 'kme-caret' })]);
      b.addEventListener('click', function () { self.openSymbolPanel(b, p); });
      row1.appendChild(b);
    });
    var row2 = h('div', { class: 'kme-row kme-row-templates' });
    KME.TEMPLATE_PALETTES.forEach(function (p) {
      var b = h('button', { class: 'kme-pal kme-pal-tpl', title: p.title, type: 'button', onmousedown: function (e) { e.preventDefault(); } },
        [h('img', { src: self.iconBase + p.icon, alt: p.title, draggable: 'false' }), h('i', { class: 'kme-caret' })]);
      b.addEventListener('click', function () { self.openTemplatePanel(b, p); });
      row2.appendChild(b);
    });
    // ---------------------------------------------------------------- tabs
    this.tabHeads = h('div', { class: 'kme-tabs' });
    this.tabBody = h('div', { class: 'kme-tabbody' });
    KME.TABS.forEach(function (tab, i) {
      var th = h('button', { class: 'kme-tab' + (i === 0 ? ' active' : ''), type: 'button', text: tab.title, onmousedown: function (e) { e.preventDefault(); } });
      th.addEventListener('click', function () { self.showTab(i); });
      self.tabHeads.appendChild(th);
    });
    // ---------------------------------------------------------------- editor + latex
    this.banner = h('div', { class: 'kme-banner', hidden: '' });
    this.editorHost = h('div', { class: 'kme-editor-host' });
    this.latexBox = h('textarea', { class: 'kme-latex', rows: '2', spellcheck: 'false', placeholder: 'LaTeX: \\frac{a}{b}, \\sqrt{x}, x^{2} ...' });
    this.latexBox.addEventListener('focus', function () { self.latexEditing = true; });
    this.latexBox.addEventListener('blur', function () { self.latexEditing = false; });
    this.latexBox.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); self.applyLatex(); } });
    this.eachLine = h('input', { type: 'checkbox', id: 'kme-eachline' });
    var latexBar = h('div', { class: 'kme-latexbar' }, [
      h('label', { class: 'kme-lbl', text: t.latex }), this.latexBox,
      h('div', { class: 'kme-latex-actions' }, [
        h('button', { type: 'button', class: 'kme-cmd', text: t.apply, onclick: function () { self.applyLatex(); } }),
        h('button', { type: 'button', class: 'kme-cmd', text: t.copyLatex, onclick: function () { self.copyText(self.getLatex()); } }),
        h('button', { type: 'button', class: 'kme-cmd', text: t.copyMathML, onclick: function () { self.copyText(self.getMathML()); } })
      ])
    ]);
    this.status = h('div', { class: 'kme-status' }, [
      h('label', { class: 'kme-chk' }, [this.eachLine, ' ' + t.eachLine]),
      this.statusMsg = h('span', { class: 'kme-msg' }),
      this.statusInfo = h('span', { class: 'kme-info', text: 'KBIS Math Editor' })
    ]);
    this.popup = h('div', { class: 'kme-popup', hidden: '' });
    this.toastEl = h('div', { class: 'kme-toast', hidden: '' });
    [cmdbar, row1, row2, this.tabHeads, this.tabBody, this.banner, this.editorHost, latexBar, this.status, this.popup, this.toastEl].forEach(function (x) { self.el.appendChild(x); });

    this.editor = new KME.EditorView(this.editorHost, {
      fontSize: 28, zoom: 1.25,
      onChange: function () { self.changed(); },
      onFormatChange: function () { self.syncFormat(); }
    });
    this.editor.onShortcut = function (ev) { return self.shortcut(ev); };
    document.addEventListener('mousedown', function (e) { if (!self.popup.hidden && !self.popup.contains(e.target) && !(e.target.closest && e.target.closest('.kme-pal'))) self.closePopup(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !self.popup.hidden) { self.closePopup(); e.stopPropagation(); } }, true);
    this.showTab(0);
    this.changed();
    setTimeout(function () { self.editor.focus(); }, 50);
  };

  // ---------------------------------------------------------------- palettes
  App.prototype.closePopup = function () { this.popup.hidden = true; this.popup.innerHTML = ''; this.openFor = null; };
  App.prototype.placePopup = function (anchor) {
    var r = anchor.getBoundingClientRect(), pr = this.el.getBoundingClientRect();
    this.popup.hidden = false;
    var left = r.left - pr.left, top = r.bottom - pr.top + 2;
    this.popup.style.left = '0px'; this.popup.style.top = top + 'px';
    var w = this.popup.offsetWidth;
    if (left + w > pr.width - 4) left = Math.max(4, pr.width - w - 4);
    this.popup.style.left = left + 'px';
  };
  App.prototype.openSymbolPanel = function (anchor, p) {
    var self = this;
    if (this.openFor === anchor) { this.closePopup(); return; }
    this.popup.innerHTML = '';
    var grid = h('div', { class: 'kme-grid kme-grid-sym' });
    grid.style.gridTemplateColumns = 'repeat(' + p.columns + ', 30px)';
    p.items.forEach(function (ch) {
      var label = /^[ -​ ]$/.test(ch) ? '␣' : ch;
      var b = h('button', { type: 'button', class: 'kme-cell', title: 'U+' + ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0'), onmousedown: function (e) { e.preventDefault(); } }, [label]);
      b.addEventListener('click', function () { self.editor.root.insertText(ch); self.closePopup(); self.editor.focus(); });
      grid.appendChild(b);
    });
    this.popup.appendChild(h('div', { class: 'kme-popup-title', text: p.title }));
    this.popup.appendChild(grid);
    this.placePopup(anchor);
    this.openFor = anchor;
  };
  App.prototype.openTemplatePanel = function (anchor, p) {
    var self = this;
    if (this.openFor === anchor) { this.closePopup(); return; }
    this.popup.innerHTML = '';
    var grid = h('div', { class: 'kme-grid kme-grid-tpl' });
    grid.style.gridTemplateColumns = 'repeat(' + p.panel.columns + ', auto)';
    p.panel.items.forEach(function (it, idx) {
      if (it.cmd === 'None') { grid.appendChild(h('span', { class: 'kme-cell kme-empty' })); return; }
      var b = h('button', { type: 'button', class: 'kme-cell kme-cell-img', title: it.cmd + (it.param != null ? ' ' + JSON.stringify(it.param) : ''), onmousedown: function (e) { e.preventDefault(); } },
        [h('img', { src: self.iconBase + 'Commands/' + it.img, draggable: 'false', alt: '' })]);
      b.addEventListener('click', function () { self.closePopup(); self.runCommand(it.cmd, it.param); });
      grid.appendChild(b);
      void idx;
    });
    this.popup.appendChild(h('div', { class: 'kme-popup-title', text: p.title }));
    this.popup.appendChild(grid);
    this.placePopup(anchor);
    this.openFor = anchor;
  };
  App.prototype.runCommand = function (cmd, param) {
    var self = this;
    if (cmd === 'CustomMatrix') { this.matrixDialog(param); return; }
    if (cmd === 'SquareRoot' || cmd === 'nRoot') param = null;
    this.editor.root.executeCommand(cmd, param);
    this.editor.focus();
    void self;
  };
  App.prototype.showTab = function (i) {
    var self = this, tab = KME.TABS[i];
    Array.prototype.forEach.call(this.tabHeads.children, function (c, k) { c.classList.toggle('active', k === i); });
    this.tabBody.innerHTML = '';
    tab.items.forEach(function (latex) {
      var b = h('button', { type: 'button', class: 'kme-tabitem', title: latex, onmousedown: function (e) { e.preventDefault(); } });
      b.appendChild(self.preview(latex, 15));
      b.addEventListener('click', function () { self.insertLatexAtCaret(latex); });
      self.tabBody.appendChild(b);
    });
  };
  App.prototype.preview = function (latex, size) {
    this.previewCache = this.previewCache || {};
    var key = latex + '|' + size;
    if (!this.previewCache[key]) {
      var r = new KME.EquationRoot({ fontSize: size, padding: 2 });
      try { KME.LatexImport.load(r, latex); } catch (e) { r.reset(); r.insertText(latex); }
      r.container.childEquations.forEach(function () { });
      r.anchor = null;
      var c = KME.renderToCanvas(r, 1);
      this.previewCache[key] = c.toDataURL();
    }
    var img = new Image();
    img.src = this.previewCache[key];
    img.draggable = false;
    img.onload = function () { img.style.width = (img.naturalWidth / (window.devicePixelRatio || 1)) + 'px'; };
    return img;
  };
  App.prototype.insertLatexAtCaret = function (latex) {
    var root = this.editor.root;
    var tmp = new KME.EquationRoot({ fontSize: root.baseFontSize });
    KME.LatexImport.load(tmp, latex);
    tmp.selectAll();
    var frag = tmp.copySelection();
    root.pushUndo();
    if (root.hasSelection) root.deleteSelection();
    root.pasteFragment(frag);
    root.changed();
    this.editor.focus();
  };

  // ---------------------------------------------------------------- dialogs
  App.prototype.dialog = function (title, fields, onOk) {
    var self = this, t = this.t;
    var inputs = fields.map(function (f) { return h('input', { type: f.type || 'text', value: f.value, min: f.min || '', max: f.max || '', class: 'kme-dlg-in' }); });
    var box = h('div', { class: 'kme-dialog' }, [h('div', { class: 'kme-popup-title', text: title })].concat(fields.map(function (f, i) {
      return h('label', { class: 'kme-dlg-row' }, [h('span', { text: f.label }), inputs[i]]);
    })).concat([h('div', { class: 'kme-dlg-btns' }, [
      h('button', { type: 'button', class: 'kme-cmd primary', text: t.ok, onclick: function () { var v = inputs.map(function (x) { return x.value; }); close(); onOk(v); } }),
      h('button', { type: 'button', class: 'kme-cmd', text: t.cancel, onclick: function () { close(); } })
    ])]));
    var veil = h('div', { class: 'kme-veil' }, [box]);
    function close() { veil.remove(); self.editor.focus(); }
    inputs.forEach(function (x) { x.addEventListener('keydown', function (e) { if (e.key === 'Enter') box.querySelector('.primary').click(); if (e.key === 'Escape') close(); }); });
    this.el.appendChild(veil);
    setTimeout(function () { inputs[0].focus(); inputs[0].select(); }, 10);
  };
  App.prototype.matrixDialog = function (param) {
    var self = this, t = this.t;
    this.dialog(t.matrixTitle, [{ label: t.rows, value: String((param && param[0]) || 3), type: 'number', min: 1, max: 30 }, { label: t.cols, value: String((param && param[1]) || 3), type: 'number', min: 1, max: 30 }], function (v) {
      var r = Math.max(1, Math.min(30, parseInt(v[0], 10) || 1)), c = Math.max(1, Math.min(30, parseInt(v[1], 10) || 1));
      self.editor.root.executeCommand('Matrix', [r, c]);
    });
  };
  App.prototype.unicodeDialog = function () {
    var self = this, t = this.t;
    this.dialog(t.unicode, [{ label: 'U+', value: '2211' }], function (v) {
      var cp = parseInt(String(v[0]).replace(/^(U\+|0x)/i, ''), 16);
      if (cp > 0 && cp < 0x110000) self.editor.root.insertText(String.fromCodePoint(cp));
    });
  };

  // ---------------------------------------------------------------- shortcuts (MathType compatible where possible)
  App.prototype.shortcut = function (ev) {
    var ctrl = ev.ctrlKey || ev.metaKey, r = this.editor.root, k = ev.key;
    if (!ctrl) return false;
    if (ev.shiftKey && (k === 'E' || k === 'e')) { r.applyFormat('mode', 'Text'); this.syncFormat(); return true; }
    if (ev.shiftKey && (k === '=' || k === '+')) { r.applyFormat('mode', 'Math'); this.syncFormat(); return true; }
    if (ev.shiftKey && (k === '{' || k === '[')) { r.executeCommand('LeftRightBracket', ['LeftCurly', 'RightCurly']); return true; }
    switch (k.toLowerCase()) {
      case 'f': r.executeCommand('Division', 'DivRegular'); return true;
      case '/': r.executeCommand('Division', 'DivSlanted'); return true;
      case 'r': r.executeCommand('SquareRoot'); return true;
      case 'h': r.executeCommand('Super', 'Right'); return true;
      case 'l': r.executeCommand('Sub', 'Right'); return true;
      case 'j': r.executeCommand('SubAndSuper', 'Right'); return true;
      case '9': case '0': r.executeCommand('LeftRightBracket', ['LeftRound', 'RightRound']); return true;
      case '[': case ']': r.executeCommand('LeftRightBracket', ['LeftSquare', 'RightSquare']); return true;
      case 'm': this.matrixDialog([2, 2]); return true;
    }
    return false;
  };
  App.prototype.syncFormat = function () {
    var f = this.editor.root.currentFormat();
    this.styleSel.value = f.mode;
    this.boldBtn.classList.toggle('on', !!f.bold);
    this.italicBtn.classList.toggle('on', !!f.italic);
  };

  // ---------------------------------------------------------------- model I/O
  App.prototype.changed = function () {
    if (!this.latexEditing) this.latexBox.value = this.getLatex();
    this.syncFormat();
    if (this.onChange) this.onChange();
  };
  App.prototype.getLatex = function () { return KME.LatexExport.toLatex(this.editor.root, { dialect: 'standard' }); };
  App.prototype.getMathML = function () { return KME.MathMLExport.toMathML(this.editor.root); };
  App.prototype.isEmpty = function () { return this.editor.root.isEmpty; };
  App.prototype.loadLatex = function (latex) {
    KME.LatexImport.load(this.editor.root, latex);
    this.editor.root.undoStack = [];
    this.changed();
  };
  App.prototype.applyLatex = function () {
    try { KME.LatexImport.load(this.editor.root, this.latexBox.value); this.message(''); }
    catch (e) { this.message(this.t.latexError + e.message, true); }
    this.latexEditing = false;
    this.editor.focus();
  };
  App.prototype.copyText = function (s) {
    var self = this;
    var done = function () { self.toast(self.t.copied); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(s).then(done, function () { fallback(); });
    else fallback();
    function fallback() {
      var ta = h('textarea'); ta.value = s; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { /* ignore */ }
      ta.remove();
    }
  };
  App.prototype.pasteFromClipboard = function () {
    var self = this;
    if (navigator.clipboard && navigator.clipboard.readText) navigator.clipboard.readText().then(function (t) { self.editor.pasteData(null, t, null); }, function () { document.execCommand('paste'); });
    else document.execCommand('paste');
  };
  App.prototype.message = function (s, isError) { this.statusMsg.textContent = s || ''; this.statusMsg.classList.toggle('error', !!isError); };
  App.prototype.toast = function (s, ms) {
    var el = this.toastEl;
    el.textContent = s; el.hidden = false;
    clearTimeout(this._toast);
    this._toast = setTimeout(function () { el.hidden = true; }, ms || 2200);
  };
  /** banner shown when the plugin opened on a paragraph that already holds equations */
  App.prototype.showCandidates = function (cands, current, onPick) {
    var self = this, t = this.t;
    this.banner.innerHTML = '';
    if (!cands || !cands.length) { this.banner.hidden = true; return; }
    this.banner.hidden = false;
    if (current != null) this.banner.appendChild(h('span', { class: 'kme-banner-text', text: t.editing }));
    else this.banner.appendChild(h('span', { class: 'kme-banner-text', text: t.found }));
    cands.forEach(function (c, i) {
      var b = h('button', { type: 'button', class: 'kme-cand' + (i === current ? ' active' : ''), title: c.latex });
      b.appendChild(self.preview(c.latex, 13));
      b.addEventListener('click', function () { onPick(i); });
      self.banner.appendChild(b);
    });
    var nb = h('button', { type: 'button', class: 'kme-cmd' + (current == null ? ' active' : ''), text: t.newInstead });
    nb.addEventListener('click', function () { onPick(null); });
    this.banner.appendChild(nb);
  };

  // ---------------------------------------------------------------- MathType import (filled by convert/mathtype.js)
  App.prototype.mathTypeImport = function () {
    if (KME.MathTypeUI) KME.MathTypeUI.open(this); else this.toast('MathType');
  };

  KME.App = App;
  KME.h = h;
  KME.I18N = I18N;
})(window.KME = window.KME || {});
