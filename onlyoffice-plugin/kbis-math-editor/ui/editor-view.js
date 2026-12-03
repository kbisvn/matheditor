/*
 * KBIS Math Editor — editing surface (port of Controls/EditorControl.axaml.cs).
 * Canvas rendering of EquationRoot, blinking caret, mouse selection and a hidden
 * <textarea> that receives keyboard and IME input (Vietnamese Telex/VNI via ibus/fcitx).
 */
(function (KME) {
  'use strict';

  function EditorView(host, opts) {
    opts = opts || {};
    var self = this;
    this.host = host;
    this.zoom = opts.zoom || 1;
    this.onChange = opts.onChange || function () { };
    this.root = new KME.EquationRoot({
      fontSize: opts.fontSize || 28,
      onChange: function () { self.requestPaint(); self.onChange(); },
      onFormatChange: function () { if (opts.onFormatChange) opts.onFormatChange(); }
    });
    host.classList.add('kme-editor');
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'kme-canvas';
    this.input = document.createElement('textarea');
    this.input.className = 'kme-input';
    this.input.setAttribute('autocomplete', 'off');
    this.input.setAttribute('autocorrect', 'off');
    this.input.setAttribute('autocapitalize', 'off');
    this.input.setAttribute('spellcheck', 'false');
    this.input.setAttribute('aria-label', 'Math input');
    host.appendChild(this.canvas);
    host.appendChild(this.input);
    this.caretOn = true;
    this.composing = false;
    this.bind();
    this.blink = setInterval(function () { self.caretOn = !self.caretOn; self.paintCaretOnly(); }, 530);
    this.resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(function () { self.paint(); }) : null;
    if (this.resizeObserver) this.resizeObserver.observe(host);
    this.paint();
  }

  EditorView.prototype.toModel = function (ev) {
    var r = this.canvas.getBoundingClientRect();
    return { x: (ev.clientX - r.left) / this.zoom, y: (ev.clientY - r.top) / this.zoom };
  };
  EditorView.prototype.focus = function () { try { this.input.focus({ preventScroll: true }); } catch (e) { this.input.focus(); } };

  EditorView.prototype.bind = function () {
    var self = this, root = this.root, dragging = false;
    this.canvas.addEventListener('mousedown', function (ev) {
      if (ev.button !== 0) return;
      ev.preventDefault();
      if (ev.detail === 2) root.doubleClick(self.toModel(ev));
      else if (ev.detail >= 3) { root.selectAll(); root.onChange(); }
      else { root.click(self.toModel(ev), ev.shiftKey); dragging = true; }
      self.resetBlink(); self.focus();
    });
    window.addEventListener('mousemove', function (ev) {
      if (!dragging) return;
      root.drag(self.toModel(ev));
      self.resetBlink();
    });
    window.addEventListener('mouseup', function () { dragging = false; });
    this.host.addEventListener('mousedown', function (ev) { if (ev.target === self.host) { ev.preventDefault(); self.focus(); } });

    this.input.addEventListener('keydown', function (ev) {
      if (self.composing || ev.isComposing || ev.keyCode === 229) return;
      var k = ev.key;
      if (self.onShortcut && self.onShortcut(ev)) { ev.preventDefault(); return; }
      var ctrl = ev.ctrlKey || ev.metaKey;
      if (ctrl && ['c', 'x', 'v'].indexOf(k.toLowerCase()) >= 0) return; // native clipboard events
      if (root.handleKey(ev)) { ev.preventDefault(); self.resetBlink(); self.scrollCaretIntoView(); return; }
      if (k === ' ' && root.textEditorMode !== 'Text' && !ctrl) {
        // MathType ignores spaces in math style; we keep them (needed for Vietnamese), like the original editor
      }
    });
    this.input.addEventListener('compositionstart', function () { self.composing = true; });
    this.input.addEventListener('compositionend', function (ev) {
      self.composing = false;
      var t = ev.data || self.input.value;
      self.input.value = '';
      if (t) { root.insertText(t); self.resetBlink(); }
    });
    this.input.addEventListener('input', function (ev) {
      if (self.composing) return;
      var t = self.input.value;
      self.input.value = '';
      if (ev.inputType === 'deleteContentBackward') { root.handleKey({ key: 'Backspace' }); return; }
      if (t) { root.insertText(t.replace(/\r?\n/g, '')); self.resetBlink(); self.scrollCaretIntoView(); }
    });
    this.input.addEventListener('copy', function (ev) { self.copy(ev, false); });
    this.input.addEventListener('cut', function (ev) { self.copy(ev, true); });
    this.input.addEventListener('paste', function (ev) {
      ev.preventDefault();
      var cd = ev.clipboardData;
      self.pasteData(cd.getData('application/x-kbis-math'), cd.getData('text/plain'), cd.getData('text/html'));
    });
    this.input.addEventListener('blur', function () { self.hasFocus = false; self.paint(); });
    this.input.addEventListener('focus', function () { self.hasFocus = true; self.paint(); });
  };

  EditorView.prototype.copy = function (ev, cut) {
    var root = this.root;
    if (!root.hasSelection) return;
    ev.preventDefault();
    var frag = root.copySelection();
    // the LaTeX/MathML of the selection: build a temporary root holding the fragment
    var tmp = new KME.EquationRoot({ fontSize: root.baseFontSize });
    tmp.pasteFragment(frag);
    var latex = KME.LatexExport.toLatex(tmp, { dialect: 'standard' });
    ev.clipboardData.setData('text/plain', latex);
    ev.clipboardData.setData('application/x-kbis-math', JSON.stringify(frag));
    ev.clipboardData.setData('text/html', KME.MathMLExport.toMathML(tmp));
    KME.lastClipboard = frag;
    if (cut) { root.pushUndo(); root.deleteSelection(); root.changed(); }
  };
  EditorView.prototype.pasteData = function (kme, text, html) {
    var root = this.root;
    root.pushUndo();
    if (root.hasSelection) root.deleteSelection();
    var frag = null;
    if (kme) { try { frag = JSON.parse(kme); } catch (e) { frag = null; } }
    if (!frag && text && /[\\^_{}]/.test(text) && text.length < 20000) {
      try {
        var tmp = new KME.EquationRoot({ fontSize: root.baseFontSize });
        KME.LatexImport.load(tmp, text);
        tmp.selectAll();
        frag = tmp.copySelection();
      } catch (e) { frag = null; }
    }
    if (frag) root.pasteFragment(frag);
    else if (text) { var chars = Array.from(text.replace(/\r?\n/g, ' ')); for (var i = 0; i < chars.length; i++) root.activeText.consumeText(chars[i]); }
    root.changed();
  };

  EditorView.prototype.resetBlink = function () { this.caretOn = true; this.paint(); };
  EditorView.prototype.requestPaint = function () {
    var self = this;
    if (this._raf) return;
    this._raf = requestAnimationFrame(function () { self._raf = null; self.paint(); });
  };
  EditorView.prototype.setZoom = function (z) { this.zoom = Math.max(0.5, Math.min(4, z)); this.paint(); };

  EditorView.prototype.paint = function () {
    var root = this.root, dpr = window.devicePixelRatio || 1, z = this.zoom;
    root.layout();
    var w = Math.max(this.host.clientWidth, Math.ceil(root.width * z) + 40);
    var h = Math.max(this.host.clientHeight, Math.ceil(root.height * z) + 30);
    if (this.canvas.width !== Math.round(w * dpr) || this.canvas.height !== Math.round(h * dpr)) {
      this.canvas.width = Math.round(w * dpr); this.canvas.height = Math.round(h * dpr);
      this.canvas.style.width = w + 'px'; this.canvas.style.height = h + 'px';
    }
    var dc = this.canvas.getContext('2d');
    dc.setTransform(1, 0, 0, 1, 0, 0);
    dc.clearRect(0, 0, this.canvas.width, this.canvas.height);
    dc.setTransform(dpr * z, 0, 0, dpr * z, 0, 0);
    root.draw(dc);
    this.lastCaret = root.caretGeometry();
    if (this.hasFocus !== false && this.caretOn && !root.hasSelection) root.drawCaret(dc);
    // keep the IME window near the caret
    var g = this.lastCaret;
    this.input.style.left = Math.round(g.x * z) + 'px';
    this.input.style.top = Math.round((g.y + g.h) * z) + 'px';
  };
  EditorView.prototype.paintCaretOnly = function () { this.paint(); };
  EditorView.prototype.scrollCaretIntoView = function () {
    var g = this.root.caretGeometry(), z = this.zoom, h = this.host;
    var x = g.x * z, y = g.y * z;
    if (x < h.scrollLeft + 20) h.scrollLeft = Math.max(0, x - 40);
    if (x > h.scrollLeft + h.clientWidth - 20) h.scrollLeft = x - h.clientWidth + 60;
    if (y + g.h * z > h.scrollTop + h.clientHeight) h.scrollTop = y + g.h * z - h.clientHeight + 20;
    if (y < h.scrollTop) h.scrollTop = Math.max(0, y - 20);
  };

  /** Render a standalone equation (template previews, exports) to a canvas */
  KME.renderToCanvas = function (root, scale, opts) {
    opts = opts || {};
    scale = scale || 1;
    var dpr = window.devicePixelRatio || 1;
    root.layout();
    var c = document.createElement('canvas');
    var w = Math.ceil(root.width * scale), h = Math.ceil(root.height * scale);
    c.width = Math.max(1, w * dpr); c.height = Math.max(1, h * dpr);
    c.style.width = w + 'px'; c.style.height = h + 'px';
    var dc = c.getContext('2d');
    dc.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
    if (opts.background) { dc.fillStyle = opts.background; dc.fillRect(0, 0, w, h); }
    root.draw(dc, { noSelection: true, forceBlack: !!opts.forceBlack });
    return c;
  };

  KME.EditorView = EditorView;
})(window.KME = window.KME || {});
