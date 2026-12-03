/*
 * KBIS Math Editor - find MathType / Equation Editor OLE objects in a .docx (offline).
 *   KME.Zip.read(bytes)          -> Promise<{ names:[], get(name) -> Promise<Uint8Array> }>
 *   KME.DocxMathType.scan(bytes) -> Promise<[{ index, progId, target, ole, result|error }]> (document order)
 */
(function (KME) {
  'use strict';

  // ------------------------------------------------------------------ raw DEFLATE (RFC 1951), used when DecompressionStream is missing
  var LBASE = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
  var LEXT = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
  var DBASE = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
  var DEXT = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
  var CLORD = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
  function huff(lengths) { // canonical Huffman -> {counts, symbols}
    var counts = new Uint16Array(16), offs = new Uint16Array(16), syms = new Uint16Array(lengths.length), i;
    for (i = 0; i < lengths.length; i++) counts[lengths[i]]++;
    counts[0] = 0;
    for (i = 1; i < 16; i++) offs[i] = offs[i - 1] + counts[i - 1];
    for (i = 0; i < lengths.length; i++) if (lengths[i]) syms[offs[lengths[i]]++] = i;
    return { counts: counts, syms: syms };
  }
  function inflateRaw(src, sizeHint) {
    var out = new Uint8Array(Math.max(sizeHint || 0, src.length * 4, 1024)), op = 0;
    var ip = 0, bitbuf = 0, bitcnt = 0;
    function need(n) { while (bitcnt < n) { if (ip >= src.length) throw new Error('inflate: truncated'); bitbuf |= src[ip++] << bitcnt; bitcnt += 8; } }
    function bits(n) { need(n); var v = bitbuf & ((1 << n) - 1); bitbuf >>>= n; bitcnt -= n; return v; }
    function decode(h) {
      var code = 0, first = 0, index = 0;
      for (var len = 1; len < 16; len++) {
        code |= bits(1);
        var c = h.counts[len];
        if (code - c < first) return h.syms[index + (code - first)];
        index += c; first += c; first <<= 1; code <<= 1;
      }
      throw new Error('inflate: bad code');
    }
    function grow(n) { if (op + n > out.length) { var o2 = new Uint8Array(Math.max(out.length * 2, op + n)); o2.set(out); out = o2; } }
    var fixedL, fixedD;
    var last;
    do {
      last = bits(1);
      var type = bits(2);
      if (type === 0) {
        bitbuf = 0; bitcnt = 0;
        var len = src[ip] | (src[ip + 1] << 8); ip += 4;
        grow(len); out.set(src.subarray(ip, ip + len), op); op += len; ip += len;
        continue;
      }
      var lh, dh;
      if (type === 1) {
        if (!fixedL) {
          var l = new Uint8Array(288), i;
          for (i = 0; i < 144; i++) l[i] = 8; for (; i < 256; i++) l[i] = 9; for (; i < 280; i++) l[i] = 7; for (; i < 288; i++) l[i] = 8;
          fixedL = huff(l); var d = new Uint8Array(30); d.fill(5); fixedD = huff(d);
        }
        lh = fixedL; dh = fixedD;
      } else if (type === 2) {
        var hlit = bits(5) + 257, hdist = bits(5) + 1, hclen = bits(4) + 4;
        var cl = new Uint8Array(19);
        for (var q = 0; q < hclen; q++) cl[CLORD[q]] = bits(3);
        var ch = huff(cl), lens = new Uint8Array(hlit + hdist), n = 0;
        while (n < hlit + hdist) {
          var sym = decode(ch);
          if (sym < 16) lens[n++] = sym;
          else if (sym === 16) { var prev = lens[n - 1], r = 3 + bits(2); while (r--) lens[n++] = prev; }
          else if (sym === 17) { var z = 3 + bits(3); n += z; }
          else { var z2 = 11 + bits(7); n += z2; }
        }
        lh = huff(lens.subarray(0, hlit)); dh = huff(lens.subarray(hlit));
      } else throw new Error('inflate: bad block');
      for (;;) {
        var s = decode(lh);
        if (s < 256) { grow(1); out[op++] = s; }
        else if (s === 256) break;
        else {
          s -= 257;
          var length = LBASE[s] + bits(LEXT[s]);
          var ds = decode(dh), dist = DBASE[ds] + bits(DEXT[ds]);
          grow(length);
          for (var k = 0; k < length; k++) { out[op] = out[op - dist]; op++; }
        }
      }
    } while (!last);
    return out.subarray(0, op);
  }

  async function inflate(data, size) {
    if (typeof DecompressionStream !== 'undefined') {
      try {
        var ds = new DecompressionStream('deflate-raw');
        var buf = await new Response(new Blob([data]).stream().pipeThrough(ds)).arrayBuffer();
        return new Uint8Array(buf);
      } catch (e) { /* fall back to the JS inflater */ }
    }
    return inflateRaw(data, size);
  }

  // ------------------------------------------------------------------ ZIP reader (central directory)
  function readZip(bytes) {
    var b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    var dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
    var eocd = -1;
    for (var i = b.length - 22; i >= Math.max(0, b.length - 65557); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) throw new Error('Không phải tệp .docx hợp lệ (không đọc được ZIP)');
    var count = dv.getUint16(eocd + 10, true), cd = dv.getUint32(eocd + 16, true);
    var files = {}, names = [];
    var dec = new TextDecoder('utf-8');
    for (var n = 0, p = cd; n < count; n++) {
      if (dv.getUint32(p, true) !== 0x02014b50) break;
      var method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), usize = dv.getUint32(p + 24, true);
      var nl = dv.getUint16(p + 28, true), el = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), lho = dv.getUint32(p + 42, true);
      var name = dec.decode(b.subarray(p + 46, p + 46 + nl));
      files[name] = { method: method, csize: csize, usize: usize, lho: lho };
      names.push(name);
      p += 46 + nl + el + cl;
    }
    return {
      names: names,
      has: function (name) { return !!files[name]; },
      get: async function (name) {
        var f = files[name];
        if (!f) return null;
        var lnl = dv.getUint16(f.lho + 26, true), lel = dv.getUint16(f.lho + 28, true);
        var start = f.lho + 30 + lnl + lel, data = b.subarray(start, start + f.csize);
        if (f.method === 0) return data;
        if (f.method === 8) return inflate(data, f.usize);
        throw new Error('ZIP: phương thức nén ' + f.method + ' không hỗ trợ');
      },
      text: async function (name) { var d = await this.get(name); return d ? dec.decode(d) : null; }
    };
  }

  // ------------------------------------------------------------------ DOCX scan
  function attr(tag, name) {
    var m = new RegExp('\\s' + name + '="([^"]*)"').exec(tag);
    return m ? m[1] : null;
  }
  function resolveTarget(target) {
    if (/^\//.test(target)) return target.slice(1);
    var parts = ('word/' + target).split('/'), out = [];
    parts.forEach(function (x) { if (x === '..') out.pop(); else if (x !== '.') out.push(x); });
    return out.join('/');
  }
  var EQ_PROGID = /^(Equation\.(DSMT\d*|3|2)|MathType)/i;

  /** list MathType/Equation OLE objects in the main document, in document order */
  async function scan(bytes) {
    var zip = readZip(bytes);
    var doc = await zip.text('word/document.xml');
    if (!doc) throw new Error('Tệp không có word/document.xml');
    var rels = (await zip.text('word/_rels/document.xml.rels')) || '';
    var relMap = {};
    rels.replace(/<Relationship\b[^>]*>/g, function (t) { relMap[attr(t, 'Id')] = attr(t, 'Target'); return t; });
    var found = [], re = /<o:OLEObject\b[^>]*>/g, m, index = 0;
    while ((m = re.exec(doc))) {
      var tag = m[0], progId = attr(tag, 'ProgID') || '', rid = attr(tag, 'r:id');
      if (!EQ_PROGID.test(progId)) { index++; continue; } // other OLE objects still count for the editor's numbering
      var target = relMap[rid] ? resolveTarget(relMap[rid]) : null;
      var entry = { index: found.length, oleIndex: index++, progId: progId, rid: rid, target: target, pos: m.index };
      try {
        var ole = target ? await zip.get(target) : null;
        if (!ole) throw new Error('Không tìm thấy dữ liệu nhúng ' + (target || rid));
        entry.ole = ole;
        entry.result = KME.MTEF.fromOle(ole);
      } catch (e) { entry.error = String(e && e.message || e); }
      found.push(entry);
    }
    return found;
  }

  KME.Zip = { read: readZip, inflateRaw: inflateRaw, inflate: inflate };
  KME.DocxMathType = { scan: scan };
})(window.KME = window.KME || {});
