/*
 * KBIS Math Editor - "Read MathType" dialog.
 * ONLYOFFICE keeps MathType equations as OLE pictures and does not expose their data to plugins,
 * so the equations are decoded from the .docx file itself (picked by the user), matched by order
 * with the OLE objects of the open document, and replaced by native OMML equations.
 */
(function (KME) {
  'use strict';
  var h = function () { return KME.h.apply(null, arguments); };

  var T = {
    vi: {
      title: 'Công thức MathType trong tài liệu',
      intro: 'ONLYOFFICE chỉ hiển thị công thức MathType dưới dạng ảnh. Hãy chọn đúng tệp .docx đang mở (đã lưu) để KBIS Math Editor đọc dữ liệu MathType gốc, rồi sửa hoặc chuyển sang công thức Word (OMML).',
      pick: 'Chọn tệp .docx…', drop: 'hoặc kéo thả tệp vào đây', reading: 'Đang đọc…',
      none: 'Không tìm thấy công thức MathType / Equation Editor trong tệp này.',
      count: function (n, m) { return 'Tìm thấy ' + n + ' công thức MathType trong tệp' + (m == null ? '.' : ', tài liệu đang mở có ' + m + '.'); },
      mismatch: 'Số công thức trong tệp khác với tài liệu đang mở. Hãy lưu tài liệu (Ctrl+S) rồi chọn lại đúng tệp, nếu không công thức có thể bị thay nhầm chỗ.',
      edit: 'Sửa', convertAll: 'Chuyển tất cả sang công thức Word', convertSel: 'Chuyển các công thức đã chọn', close: 'Đóng',
      editing: function (i) { return 'Đang sửa công thức MathType số ' + (i + 1) + ' — bấm “Chèn” để thay vào tài liệu.'; },
      converting: 'Đang chuyển…', done: function (n) { return 'Đã chuyển ' + n + ' công thức sang OMML.'; },
      failed: 'Lỗi đọc công thức', warn: 'Lưu ý', notDocx: 'Hãy chọn tệp .docx (Word 2007 trở lên). Tệp .doc cũ cần lưu lại dạng .docx trước.',
      needHost: 'Chức năng thay thế chỉ có khi chạy trong ONLYOFFICE.'
    },
    en: {
      title: 'MathType equations in the document',
      intro: 'ONLYOFFICE shows MathType equations as pictures only. Pick the saved .docx file that is open so KBIS Math Editor can read the original MathType data, then edit it or convert it to Word equations (OMML).',
      pick: 'Choose .docx file…', drop: 'or drop the file here', reading: 'Reading…',
      none: 'No MathType / Equation Editor equations found in this file.',
      count: function (n, m) { return 'Found ' + n + ' MathType equations in the file' + (m == null ? '.' : ', the open document has ' + m + '.'); },
      mismatch: 'The number of equations differs from the open document. Save the document (Ctrl+S) and pick the right file, otherwise equations may be replaced in the wrong place.',
      edit: 'Edit', convertAll: 'Convert all to Word equations', convertSel: 'Convert selected', close: 'Close',
      editing: function (i) { return 'Editing MathType equation #' + (i + 1) + ' — press “Insert” to replace it in the document.'; },
      converting: 'Converting…', done: function (n) { return 'Converted ' + n + ' equations to OMML.'; },
      failed: 'Cannot read equation', warn: 'Note', notDocx: 'Please choose a .docx file (Word 2007 or later). Save old .doc files as .docx first.',
      needHost: 'Replacing is only available inside ONLYOFFICE.'
    }
  };

  function buildRoot(items, size) {
    var r = new KME.EquationRoot({ fontSize: size || 16, padding: 2 });
    KME.LatexImport.loadItems(r, items);
    r.anchor = null;
    return r;
  }
  function toMathML(items) { return KME.MathMLExport.toMathML(buildRoot(items, 20)); }

  var MathTypeUI = {
    state: null, // last scanned file: { name, list }
    open: function (app) {
      var t = T[app.lang] || T.vi, self = this;
      var status = h('div', { class: 'kme-mt-status' });
      var list = h('div', { class: 'kme-mt-list' });
      list.hidden = true;
      var file = h('input', { type: 'file', accept: '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
      file.style.display = 'none';
      var pickBtn = h('button', { type: 'button', class: 'kme-cmd primary', text: t.pick, onclick: function () { file.click(); } });
      var drop = h('div', { class: 'kme-mt-drop' }, [pickBtn, h('span', { text: ' ' + t.drop })]);
      var convAll = h('button', { type: 'button', class: 'kme-cmd', text: t.convertAll });
      var convSel = h('button', { type: 'button', class: 'kme-cmd', text: t.convertSel });
      convAll.disabled = convSel.disabled = true;
      var closeBtn = h('button', { type: 'button', class: 'kme-cmd', text: t.close, onclick: function () { close(); } });
      var box = h('div', { class: 'kme-dialog kme-mt-dialog' }, [
        h('div', { class: 'kme-popup-title', text: t.title }),
        h('div', { class: 'kme-mt-intro', text: t.intro }),
        drop, file, status, list,
        h('div', { class: 'kme-dlg-btns' }, [convSel, convAll, closeBtn])
      ]);
      var veil = h('div', { class: 'kme-veil' }, [box]);
      function close() { veil.remove(); app.editor.focus(); }
      veil.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
      app.el.appendChild(veil);

      function setStatus(s, cls) { status.textContent = s || ''; status.className = 'kme-mt-status ' + (cls || ''); }

      function render(entries, docCount) {
        list.innerHTML = '';
        list.hidden = !entries.length;
        if (!entries.length) { setStatus(t.none, 'error'); return; }
        var msg = t.count(entries.length, docCount);
        if (docCount != null && docCount !== entries.length) { setStatus(msg + ' ' + t.mismatch, 'error'); }
        else setStatus(msg);
        entries.forEach(function (e) {
          var chk = h('input', { type: 'checkbox' });
          chk.checked = !e.error;
          chk.disabled = !!e.error;
          e.chk = chk;
          var prev;
          if (e.error) prev = h('span', { class: 'kme-mt-err', text: t.failed + ': ' + e.error });
          else {
            try {
              var c = KME.renderToCanvas(buildRoot(e.result.items, 15), 1, { forceBlack: true });
              prev = new Image(); prev.src = c.toDataURL(); prev.style.width = c.style.width;
            } catch (err) { prev = h('span', { class: 'kme-mt-err', text: String(err.message || err) }); e.error = String(err.message || err); }
          }
          var warn = e.result && e.result.warnings.length ? h('span', { class: 'kme-mt-warn', title: e.result.warnings.join('\n'), text: '⚠' }) : null;
          var edit = h('button', { type: 'button', class: 'kme-cmd', text: t.edit, onclick: function (ev) { ev.stopPropagation(); editOne(e); } });
          edit.disabled = !!e.error;
          var row = h('div', { class: 'kme-mt-item' }, [chk, h('span', { class: 'kme-mt-no', text: '#' + (e.index + 1) }), h('div', { class: 'kme-mt-prev' }, [prev]), warn, edit]);
          row.addEventListener('dblclick', function () { if (!e.error) editOne(e); });
          list.appendChild(row);
        });
        convAll.disabled = convSel.disabled = false;
      }

      function editOne(e) {
        KME.LatexImport.loadItems(app.editor.root, e.result.items);
        app.editor.root.undoStack = [];
        app.changed();
        app.target = { kind: 'mathtype', index: e.index, progId: e.progId };
        app.banner.hidden = false;
        app.banner.innerHTML = '';
        app.banner.appendChild(h('span', { class: 'kme-banner-text', text: t.editing(e.index) }));
        if (e.result.warnings.length) app.banner.appendChild(h('span', { class: 'kme-mt-warn', title: e.result.warnings.join('\n'), text: ' ⚠ ' + e.result.warnings[0] }));
        close();
      }

      function convert(entries) {
        if (!app.host || !app.host.replaceMathType) { setStatus(t.needHost, 'error'); return; }
        var jobs = entries.filter(function (e) { return !e.error; }).map(function (e) {
          return { index: e.index, mathml: toMathML(e.result.items) };
        });
        if (!jobs.length) return;
        setStatus(t.converting);
        convAll.disabled = convSel.disabled = true;
        app.host.replaceMathType(jobs, function (res) {
          if (res && res.error) { setStatus(res.error, 'error'); convAll.disabled = convSel.disabled = false; return; }
          setStatus(t.done(res ? res.replaced : jobs.length));
          self.state = null; // indexes changed in the document
          list.innerHTML = ''; list.hidden = true;
        });
      }
      convAll.addEventListener('click', function () { if (self.state) convert(self.state.list); });
      convSel.addEventListener('click', function () { if (self.state) convert(self.state.list.filter(function (e) { return e.chk && e.chk.checked; })); });

      async function load(f) {
        if (!f) return;
        if (!/\.docx$/i.test(f.name)) { setStatus(t.notDocx, 'error'); return; }
        setStatus(t.reading);
        try {
          var buf = new Uint8Array(await f.arrayBuffer());
          var entries = await KME.DocxMathType.scan(buf);
          self.state = { name: f.name, list: entries };
          var docCount = null;
          if (app.host && app.host.countMathType) {
            app.host.countMathType(function (n) { render(entries, n); });
          } else render(entries, docCount);
        } catch (err) { setStatus(String(err.message || err), 'error'); }
      }
      file.addEventListener('change', function () { load(file.files[0]); file.value = ''; });
      box.addEventListener('dragover', function (e) { e.preventDefault(); box.classList.add('drag'); });
      box.addEventListener('dragleave', function () { box.classList.remove('drag'); });
      box.addEventListener('drop', function (e) { e.preventDefault(); box.classList.remove('drag'); load(e.dataTransfer.files[0]); });

      if (this.state && this.state.list.length) {
        var st = this.state;
        if (app.host && app.host.countMathType) app.host.countMathType(function (n) { render(st.list, n); });
        else render(st.list, null);
      }
      setTimeout(function () { pickBtn.focus(); }, 10);
    },
    toMathML: toMathML
  };

  KME.MathTypeUI = MathTypeUI;
})(window.KME = window.KME || {});
