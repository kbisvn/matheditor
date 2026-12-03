/*
 * KBIS Math Editor - ONLYOFFICE Document Editor plugin glue.
 * Only documented plugin / Office JavaScript API calls are used:
 *   GetVersion (plugin method), callCommand + Asc.scope,
 *   ApiDocument.AddMathEquation (8.2+, "mathml" 9.1+), GetRangeBySelect, GetCurrentParagraph (9.0+),
 *   ApiParagraph.GetElement / RemoveElement / AddElement, ApiMath.GetText (9.5+),
 *   ApiDocument.GetAllOleObjects, ApiOleObject.GetApplicationId, ApiDrawing.Select / Delete / GetParentParagraph.
 */
(function (window) {
  'use strict';
  var KME = window.KME;
  var plugin = window.Asc && window.Asc.plugin;
  var app = null;
  var ver = { major: 0, minor: 0, text: '' };
  var state = { cands: [], target: null };

  function atLeast(maj, min) { return ver.major > maj || (ver.major === maj && ver.minor >= min); }
  function parseVersion(s) {
    var m = /(\d+)\.(\d+)/.exec(String(s || ''));
    if (m) { ver.major = +m[1]; ver.minor = +m[2]; }
    ver.text = String(s || '');
  }
  function fmt() { return atLeast(9, 1) ? 'mathml' : 'latex'; }
  function payload(root, eachLine) {
    var useML = fmt() === 'mathml';
    var lines = (root.container || root).childEquations.length;
    if (eachLine && lines > 1) {
      if (useML) return KME.MathMLExport.linesToMathML(root, { display: false });
      return KME.LatexExport.linesToLatex(root, { dialect: 'standard' });
    }
    return [useML ? KME.MathMLExport.toMathML(root, { display: false }) : KME.LatexExport.toLatex(root, { dialect: 'standard' })];
  }

  // ------------------------------------------------------------------ commands executed inside the editor
  /* eslint-disable no-undef */
  function cmdDetect() {
    var doc = Api.GetDocument();
    var range = doc.GetRangeBySelect();
    var paras = range ? range.GetAllParagraphs() : [];
    if (!paras.length && doc.GetCurrentParagraph) { var cp = doc.GetCurrentParagraph(); if (cp) paras = [cp]; }
    var cands = [], onlyMath = true;
    for (var pi = 0; pi < paras.length && pi < 30; pi++) {
      var P = paras[pi];
      for (var k = 0; k < P.GetElementsCount(); k++) {
        var e = P.GetElement(k), ct = e && e.GetClassType ? e.GetClassType() : '';
        if (ct === 'math') cands.push({ pi: pi, pos: k, latex: e.GetText('latex') });
        else if (ct === 'run' && /\S/.test((e.GetText() || '').replace(/​/g, ''))) onlyMath = false;
      }
    }
    return JSON.stringify({ sel: !!range, cands: cands, onlyMath: onlyMath });
  }
  function cmdInsert() {
    var doc = Api.GetDocument(), items = Asc.scope.items, format = Asc.scope.format, tg = Asc.scope.target;
    if (tg) { // replace an existing equation (same paragraph list as cmdDetect)
      var range = doc.GetRangeBySelect();
      var paras = range ? range.GetAllParagraphs() : [];
      if (!paras.length && doc.GetCurrentParagraph) { var cp = doc.GetCurrentParagraph(); if (cp) paras = [cp]; }
      var P = paras[tg.pi], e = P ? P.GetElement(tg.pos) : null;
      if (e && e.GetClassType() === 'math') {
        P.RemoveElement(tg.pos);
        var run = Api.CreateRun();
        run.AddText('​');
        P.AddElement(run, tg.pos);
        run.Select();
      }
    }
    for (var i = 0; i < items.length; i++) {
      if (i > 0) {
        var cur = doc.GetCurrentParagraph ? doc.GetCurrentParagraph() : null;
        if (cur) {
          var np = Api.CreateParagraph();
          cur.InsertParagraph(np, 'after', true);
          var zr = Api.CreateRun(); zr.AddText('​'); np.AddElement(zr); zr.Select();
        }
      }
      doc.AddMathEquation(items[i], format);
    }
    return true;
  }
  function cmdCountOle() {
    var oles = Api.GetDocument().GetAllOleObjects() || [], n = 0;
    for (var i = 0; i < oles.length; i++) if (/^Equation\./i.test(oles[i].GetApplicationId() || '')) n++;
    return n;
  }
  function cmdReplaceOle() {
    var doc = Api.GetDocument(), jobs = Asc.scope.jobs, format = Asc.scope.format;
    var all = doc.GetAllOleObjects() || [], oles = [];
    for (var i = 0; i < all.length; i++) if (/^Equation\./i.test(all[i].GetApplicationId() || '')) oles.push(all[i]);
    if (Asc.scope.expected != null && Asc.scope.expected !== oles.length) return JSON.stringify({ error: 'count', have: oles.length });
    jobs.sort(function (a, b) { return b.index - a.index; }); // from the end: earlier objects keep their place
    var n = 0;
    for (var j = 0; j < jobs.length; j++) {
      var o = oles[jobs[j].index];
      if (!o || !o.GetParentParagraph()) continue;
      o.Select(true);
      doc.AddMathEquation(jobs[j].mathml, format);
      if (o.GetParentParagraph()) o.Delete();
      n++;
    }
    return JSON.stringify({ replaced: n });
  }
  /* eslint-enable no-undef */

  function call(fn, scope, cb) {
    window.Asc.scope = {};
    Object.keys(scope || {}).forEach(function (k) { window.Asc.scope[k] = scope[k]; });
    plugin.callCommand(fn, false, true, function (r) { if (cb) cb(r); });
  }

  // ------------------------------------------------------------------ host interface used by the UI
  function makeHost() {
    return {
      countMathType: function (cb) { call(cmdCountOle, {}, function (n) { cb(typeof n === 'number' ? n : null); }); },
      replaceMathType: function (jobs, cb) {
        var expected = KME.MathTypeUI.state ? KME.MathTypeUI.state.list.length : null;
        call(cmdReplaceOle, { jobs: jobs, format: fmt(), expected: expected }, function (r) {
          var res = {};
          try { res = JSON.parse(r); } catch (e) { res = { error: String(r) }; }
          if (res.error === 'count') res.error = (app.lang === 'vi'
            ? 'Tài liệu đang mở có ' + res.have + ' công thức MathType, khác với tệp đã chọn. Hãy lưu tài liệu rồi chọn lại tệp.'
            : 'The open document has ' + res.have + ' MathType equations, unlike the chosen file. Save the document and pick the file again.');
          if (!res.error && KME.MathTypeUI.state) { // keep the remaining indexes in sync
            var done = jobs.map(function (j) { return j.index; });
            var st = KME.MathTypeUI.state;
            st.list = st.list.filter(function (e) { return done.indexOf(e.index) < 0; });
            st.list.forEach(function (e, i) { e.index = i; });
          }
          cb(res);
        });
      }
    };
  }

  function detect() {
    if (!atLeast(9, 5)) return; // ApiMath (reading existing equations) arrived in 9.5
    call(cmdDetect, {}, function (r) {
      var d;
      try { d = JSON.parse(r); } catch (e) { return; }
      state.cands = d.cands || [];
      if (!state.cands.length) return;
      var pick = function (i) {
        if (i == null) { state.target = null; app.target = null; app.loadLatex(''); }
        else {
          state.target = { pi: state.cands[i].pi, pos: state.cands[i].pos };
          app.target = { kind: 'math' };
          try { app.loadLatex(state.cands[i].latex); } catch (e) { app.message(e.message, true); }
        }
        app.showCandidates(state.cands, i, pick);
        app.editor.focus();
      };
      if (state.cands.length === 1 && (d.sel || d.onlyMath)) pick(0);
      else app.showCandidates(state.cands, null, pick);
    });
  }

  function insert() {
    if (!app || app.isEmpty()) { plugin.executeCommand('close', ''); return; }
    if (!atLeast(8, 2)) { app.message(app.lang === 'vi' ? 'Cần ONLYOFFICE 8.2 trở lên để chèn công thức.' : 'ONLYOFFICE 8.2 or later is required.', true); return; }
    var root = app.editor.root;
    if (app.target && app.target.kind === 'mathtype') {
      makeHost().replaceMathType([{ index: app.target.index, mathml: payload(root, false)[0] }], function (res) {
        if (res.error) { app.message(res.error, true); return; }
        plugin.executeCommand('close', '');
      });
      return;
    }
    var items = payload(root, app.eachLine.checked);
    call(cmdInsert, { items: items, format: fmt(), target: app.target && app.target.kind === 'math' ? state.target : null }, function () {
      plugin.executeCommand('close', '');
    });
  }

  function applyTheme(theme) {
    if (!theme) return;
    var dark = theme.type === 'dark' || /dark|contrast/i.test(theme.name || '');
    document.body.classList.toggle('theme-dark', dark);
    document.body.classList.toggle('theme-type-dark', dark);
  }

  function start(lang) {
    app = new KME.App(document.getElementById('kme-root'), { lang: lang || 'vi', iconBase: 'resources/icons/' });
    app.host = plugin ? makeHost() : null;
    window.kbisApp = app;
    setTimeout(function () { app.editor.focus(); }, 50);
  }

  if (!plugin) { // opened directly in a browser: stand-alone editor for testing
    window.addEventListener('DOMContentLoaded', function () { KME.Metrics.loadFonts().then(function () { start(navigator.language); }); });
    return;
  }

  plugin.init = function () {
    var lang = (plugin.info && plugin.info.lang) || 'vi';
    KME.Metrics.loadFonts().then(function () {
      start(lang);
      if (plugin.info && plugin.info.theme) applyTheme(plugin.info.theme);
      plugin.executeMethod('GetVersion', [], function (v) {
        parseVersion(v);
        if (!atLeast(8, 2)) app.message(app.lang === 'vi' ? 'Phiên bản ONLYOFFICE ' + v + ' quá cũ: cần 8.2 trở lên.' : 'ONLYOFFICE ' + v + ' is too old: 8.2+ required.', true);
        detect();
      });
    });
  };
  plugin.button = function (id) {
    if (id === 0) insert();
    else plugin.executeCommand('close', '');
  };
  plugin.onThemeChanged = function (theme) {
    if (plugin.onThemeChangedBase) plugin.onThemeChangedBase(theme);
    applyTheme(theme);
  };
  plugin.onTranslate = function () { /* UI strings come from ui/app.js (vi / en) */ };
})(window);
