/*!
 * useful-indeed: credits inside the files that the tools make
 * Master copy: shared/useful-indeed/credit.js (deploy.ps1 copies it into every tool; badge.js loads it).
 * Right-click a saved file, Properties (Windows) or Get Info (Mac), and it says which tool made it.
 *   Pictures, PDF, Word, Excel, PowerPoint, MIDI: "Made with <tool>, useful-indeed.com". The Author field is left to the person who made the file.
 *   Music and video (MUSIC below): also title, artist, album, date and a cover with the logo.
 * It works by itself on every download made with <a download>.click(). Anything that goes wrong: the file is saved without credits.
 * By hand: UICredit.apply(blob, {title, artist, album, genre, comment, date, cover}) gives a new blob.
 */
(function () {
  "use strict";
  if (window.UICredit) return;
  var LOG = window.USEFUL_VERSION_LOG || {}, HOST = /\.useful-indeed\.com$/.test(location.hostname) ? location.hostname : "useful-indeed.com";
  var APP = LOG.app || (document.title || "useful, indeed.").split(/\s[·|:–-]\s/)[0], MADE = "Made with " + APP + ", " + HOST, MUSIC = /^(Ondelle|Tutti|HymnMonizer)/i.test(APP);
  var enc = new TextEncoder(), cat = function () { var a = [].slice.call(arguments), n = 0, o, p = 0; a.forEach(function (x) { n += x.length; }); o = new Uint8Array(n); a.forEach(function (x) { o.set(x, p); p += x.length; }); return o; };
  var u8 = function () { return new Uint8Array([].slice.call(arguments)); }, s1 = function (s) { return Uint8Array.from(String(s), function (c) { var k = c.charCodeAt(0); return k < 256 ? k : 63; }); };
  var be4 = function (n) { return u8(n >>> 24 & 255, n >>> 16 & 255, n >>> 8 & 255, n & 255); }, le4 = function (n) { return u8(n & 255, n >>> 8 & 255, n >>> 16 & 255, n >>> 24 & 255); };
  var u16 = function (s) { var o = new Uint8Array(s.length * 2); for (var i = 0; i < s.length; i++) { o[i * 2] = s.charCodeAt(i) & 255; o[i * 2 + 1] = s.charCodeAt(i) >> 8; } return o; };
  var bytes = function (b) { return b.arrayBuffer().then(function (x) { return new Uint8Array(x); }); }, tag = function (a, i, n) { return String.fromCharCode.apply(null, a.subarray(i, i + (n || 4))); };

  /* ---- pictures ---- */
  var T = null; function crc(a) { if (!T) { T = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ c >>> 1 : c >>> 1; T[n] = c >>> 0; } } var r = 0xFFFFFFFF; for (var i = 0; i < a.length; i++) r = T[(r ^ a[i]) & 255] ^ r >>> 8; return (r ^ 0xFFFFFFFF) >>> 0; }
  function png(b, m) { var t = function (k, v) { var d = cat(s1("iTXt"), s1(k), u8(0, 0, 0, 0, 0), enc.encode(v)); return cat(be4(d.length - 4), d, be4(crc(d))); }; var P = [t("Software", APP + ", " + HOST), t("Comment", m.comment)]; if (m.title) P.unshift(t("Title", m.title)); return new Blob([b.slice(0, 33)].concat(P, [b.slice(33)]), { type: b.type }); }
  function jpg(b, m, h) { if (h[2] !== 255 || h[3] !== 0xE0) return b; var at = 4 + (h[4] << 8 | h[5]);
    var E = [[0x010E, 2, cat(s1(m.comment), u8(0))], [0x0131, 2, cat(s1(APP + ", " + HOST), u8(0))], [0x9C9C, 1, cat(u16(m.comment), u8(0, 0))]], n = E.length, off = 8 + 2 + n * 12 + 4, dir = [u8(n, 0)], dat = [];
    E.forEach(function (e) { dir.push(u8(e[0] & 255, e[0] >> 8, e[1], 0), le4(e[2].length), le4(off)); var d = e[2].length & 1 ? cat(e[2], u8(0)) : e[2]; dat.push(d); off += d.length; });
    var x = cat.apply(null, [s1("Exif\0\0II*\0"), le4(8)].concat(dir, [le4(0)], dat)), L = x.length + 2; return new Blob([b.slice(0, at), u8(255, 0xE1, L >> 8, L & 255), x, b.slice(at)], { type: b.type }); }

  /* ---- sound ---- */
  function id3(m) { var f = function (k, d) { return cat(s1(k), be4(d.length), u8(0, 0), d); }, tx = function (k, v) { return v ? f(k, cat(u8(1, 255, 254), u16(String(v)))) : u8(); };
    var d = cat(tx("TIT2", m.title), tx("TPE1", m.artist), tx("TALB", m.album), tx("TYER", m.date && m.date.slice(0, 4)), tx("TCON", m.genre), f("COMM", cat(u8(1), s1("eng"), u8(255, 254, 0, 0, 255, 254), u16(m.comment))), m.cover ? f("APIC", cat(u8(0), s1("image/jpeg\0"), u8(3, 0), m.cover)) : u8()), n = d.length;
    return cat(s1("ID3"), u8(3, 0, 0, n >> 21 & 127, n >> 14 & 127, n >> 7 & 127, n & 127), d); }
  function wav(b, m) { var ck = function (k, d) { return cat(s1(k), le4(d.length), d, d.length & 1 ? u8(0) : u8()); }, it = function (k, v) { return v ? ck(k, cat(s1(v), u8(0))) : u8(); };
    var x = cat(ck("LIST", cat(s1("INFO"), it("INAM", m.title), it("IART", m.artist), it("IPRD", m.album), it("IGNR", m.genre), it("ICRD", m.date), it("ICMT", m.comment), it("ISFT", APP + ", " + HOST))), ck("id3 ", id3(m))), pad = b.size & 1;
    return new Blob([b.slice(0, 4), le4(b.size - 8 + pad + x.length), b.slice(8), pad ? u8(0) : u8(), x], { type: b.type }); }
  function midi(b, m, a) { var at = 14; if (tag(a, at) !== "MTrk") return b; var d = enc.encode(m.comment).subarray(0, 120), x = cat(u8(0, 255, 1, d.length), d), L = (a[18] << 24 | a[19] << 16 | a[20] << 8 | a[21]) + x.length; return new Blob([a.slice(0, 18), be4(L), x, a.slice(22)], { type: b.type }); }

  /* ---- MP4 and M4A: the same fields as iTunes ---- */
  function box(k) { var d = cat.apply(null, [].slice.call(arguments, 1)); return cat(be4(d.length + 8), s1(k), d); }
  function ilst(m) { var it = function (k, v, t) { return v && v.length ? box(k, box("data", be4(t || 1), be4(0), typeof v === "string" ? enc.encode(v) : v)) : u8(); };
    return box("udta", box("meta", be4(0), box("hdlr", be4(0), be4(0), s1("mdirappl"), be4(0), be4(0), u8(0)), box("ilst", it("\xa9nam", m.title), it("\xa9ART", m.artist), it("aART", m.artist), it("\xa9alb", m.album), it("\xa9gen", m.genre), it("\xa9day", m.date), it("\xa9cmt", m.comment), it("desc", m.comment), it("\xa9too", APP + ", " + HOST), it("covr", m.cover, 13)))); }
  function rd4(a, i) { return (a[i] << 24 | a[i + 1] << 16 | a[i + 2] << 8 | a[i + 3]) >>> 0; }
  function wr4(a, i, v) { a.set(be4(v), i); }
  function walk(a, i, end, f) { while (i + 8 <= end) { var n = rd4(a, i); if (n < 8 || i + n > end) return; f(tag(a, i + 4), i, n); i += n; } }
  async function mp4(b, m) { var L = [], p = 0; while (p + 8 <= b.size) { var h = await bytes(b.slice(p, p + 16)), n = rd4(h, 0), hd = 8; if (n === 1) { n = rd4(h, 8) * 4294967296 + rd4(h, 12); hd = 16; } else if (!n) n = b.size - p; if (n < hd || p + n > b.size) return b; L.push({ k: tag(h, 4), p: p, n: n }); p += n; }
    var mv = L.find(function (x) { return x.k === "moov"; }); if (!mv) return b; var a = await bytes(b.slice(mv.p, mv.p + mv.n)), keep = []; walk(a, 8, a.length, function (k, i, n) { if (k !== "udta") keep.push(a.slice(i, i + n)); });
    var nu = box.apply(null, ["moov"].concat(keep, [ilst(m)])), D = nu.length - a.length, after = function (o) { return o > mv.p; };
    (function deep(i, end) { walk(nu, i, end, function (k, j, n) { if (/^(trak|mdia|minf|stbl)$/.test(k)) deep(j + 8, j + n); else if (k === "stco") for (var q = 0, c = rd4(nu, j + 12); q < c; q++) { var o = rd4(nu, j + 16 + q * 4); if (after(o)) wr4(nu, j + 16 + q * 4, o + D); } else if (k === "co64") for (q = 0, c = rd4(nu, j + 12); q < c; q++) { o = rd4(nu, j + 16 + q * 8) * 4294967296 + rd4(nu, j + 20 + q * 8); if (after(o)) { o += D; wr4(nu, j + 16 + q * 8, Math.floor(o / 4294967296)); wr4(nu, j + 20 + q * 8, o % 4294967296); } } }); })(8, nu.length);
    var out = [], from = 0, put = function (x, by) { out.push(b.slice(from, x.p)); if (by) out.push(by); from = x.p + x.n; };
    for (var q = 0; q < L.length; q++) { var x = L[q]; if (x === mv) put(x, nu); else if (x.k === "mfra") put(x); else if (x.k === "moof" && x.p > mv.p) { var f = await bytes(b.slice(x.p, x.p + x.n)), hit = 0; walk(f, 8, f.length, function (k, i, n) { if (k === "traf") walk(f, i + 8, i + n, function (k2, j) { if (k2 === "tfhd" && f[j + 11] & 1) { var o = rd4(f, j + 16) * 4294967296 + rd4(f, j + 20) + D; wr4(f, j + 16, Math.floor(o / 4294967296)); wr4(f, j + 20, o % 4294967296); hit = 1; } }); }); if (hit) put(x, f); } }
    out.push(b.slice(from)); return new Blob(out, { type: b.type }); }

  /* ---- WebM ---- */
  function el(id, d) { var n = d.length; return cat(u8.apply(null, id), u8(1, 0, 0, 0), be4(n), d); }
  function vint(a, i) { var l = 1, k = 128; while (l <= 8 && !(a[i] & k)) { l++; k >>= 1; } var v = a[i] & k - 1, all = v === k - 1; for (var q = 1; q < l; q++) { v = v * 256 + a[i + q]; all = all && a[i + q] === 255; } return { l: l, v: all ? -1 : v }; }
  async function webm(b, m) { var a = await bytes(b.slice(0, 65536)), i = 4, e = vint(a, i); i += e.l + e.v; if (rd4(a, i) !== 0x18538067) return b; var s = vint(a, i + 4); if (s.v !== -1) return b; i += 4 + s.l;
    while (i < a.length - 12 && rd4(a, i) !== 0x1F43B675) { var idl = vint(a, i).l, z = vint(a, i + idl); if (z.v < 0) return b; i += idl + z.l + z.v; } if (rd4(a, i) !== 0x1F43B675) return b;
    var S = function (k, v) { return v ? el([0x67, 0xC8], cat(el([0x45, 0xA3], enc.encode(k)), el([0x44, 0x87], enc.encode(v)))) : u8(); };
    var t = el([0x12, 0x54, 0xC3, 0x67], el([0x73, 0x73], cat(el([0x63, 0xC0], u8()), S("TITLE", m.title), S("ARTIST", m.artist), S("ALBUM", m.album), S("GENRE", m.genre), S("DATE_RELEASED", m.date), S("COMMENT", m.comment), S("ENCODED_BY", APP + ", " + HOST))));
    var c = m.cover ? el([0x19, 0x41, 0xA4, 0x69], el([0x61, 0xA7], cat(el([0x46, 0x6E], s1("cover.jpg")), el([0x46, 0x60], s1("image/jpeg")), el([0x46, 0x5C], m.cover), el([0x46, 0xAE], u8(1))))) : u8();
    return new Blob([b.slice(0, i), t, c, b.slice(i)], { type: b.type }); }

  /* ---- the cover: the logo of the tool, its name and the title ---- */
  async function cover(o) { o = o || {}; try { var l = document.querySelector("link[rel~=icon]"), im = new Image(); im.src = o.logo || (l ? l.href : "logo.svg"); await im.decode();
      var c = document.createElement("canvas"), g = c.getContext("2d"), W = c.width = c.height = 800, d = g.createRadialGradient(W / 2, W * .36, 20, W / 2, W / 2, W * .8), f = o.font || "Georgia,serif", ink = o.ink || "#fff4df"; d.addColorStop(0, o.bg1 || "#4a2c18"); d.addColorStop(1, o.bg2 || "#140b06"); g.fillStyle = d; g.fillRect(0, 0, W, W);
      g.shadowColor = "rgba(0,0,0,.45)"; g.shadowBlur = 40; g.shadowOffsetY = 14; g.drawImage(im, W / 2 - 150, 110, 300, 300); g.shadowColor = "transparent"; g.textAlign = "center";
      var line = function (s, y, z, col) { if (!s) return; g.fillStyle = col; do { g.font = z + "px " + f; z -= 2; } while (z > 18 && g.measureText(s).width > W - 110); g.fillText(s, W / 2, y); };
      line(o.name || APP, 520, 76, ink); line(o.title, 592, 40, o.accent || "#ffd98a"); line(o.sub, 644, 30, ink); g.globalAlpha = .75; line(o.host || HOST, 744, 26, ink);
      return await new Promise(function (r) { c.toBlob(function (q) { q ? bytes(q).then(r) : r(null); }, "image/jpeg", .9); }); } catch (e) { return null; } }

  function done(b) { b.__credited = true; return b; } // so a download does not write the credits twice
  async function apply(b, o) { o = o || {}; try { if (!b || b.size < 24) return b; var h = await bytes(b.slice(0, 16)), D = new Date(), m = { title: o.title || "", artist: o.artist || "", album: o.album || "", genre: o.genre || "", comment: o.comment || MADE, date: o.date || D.getFullYear() + "-" + String(D.getMonth() + 1).padStart(2, "0") + "-" + String(D.getDate()).padStart(2, "0"), cover: o.cover || null };
      if (h[0] === 137 && tag(h, 1, 3) === "PNG") return done(png(b, m)); if (h[0] === 255 && h[1] === 216) return done(jpg(b, m, h));
      var k = tag(h, 0) === "RIFF" && tag(h, 8) === "WAVE" ? wav : tag(h, 0) === "MThd" ? midi : tag(h, 4) === "ftyp" ? mp4 : rd4(h, 0) === 0x1A45DFA3 ? webm : null; if (!k) return b;
      if (k === midi) return done(midi(b, m, await bytes(b))); if (MUSIC || o.artist) { m.artist = m.artist || APP; m.album = m.album || APP; m.genre = m.genre || "Instrumental"; if (!m.cover && o.cover !== false) m.cover = await cover({ title: m.title }); } return done(await k(b, m)); } catch (e) { console.warn("credits", e); return b; } }

  /* ---- every download ---- */
  var urls = new Map(), mk = URL.createObjectURL, rv = URL.revokeObjectURL, click = HTMLAnchorElement.prototype.click;
  URL.createObjectURL = function (b) { var u = mk.call(URL, b); if (b instanceof Blob && !(b instanceof File) && !b.__credited) urls.set(u, b); return u; };
  URL.revokeObjectURL = function (u) { urls.delete(u); return rv.call(URL, u); };
  HTMLAnchorElement.prototype.click = function () { var b = this.download && urls.get(this.href), n = this.download; if (!b || !/\.(png|jpe?g|wav|midi?|m4a|mp4|webm)$/i.test(n)) return click.call(this);
    apply(b, { title: MUSIC ? n.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ") : "" }).then(function (q) { var a = document.createElement("a"), u = mk.call(URL, q); a.href = u; a.download = n; a.style.display = "none"; document.body.append(a); click.call(a); a.remove(); setTimeout(function () { rv.call(URL, u); }, 6e4); }); };

  /* ---- PDF, Word, Excel, PowerPoint: through the libraries that write them ---- */
  var X = function (s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;"); };
  function patch() { try {
      var P = window.PDFLib && PDFLib.PDFDocument && PDFLib.PDFDocument.prototype; if (P && !P.__ui) { P.__ui = 1; var sv = P.save; P.save = function () { try { this.setProducer(APP + ", " + HOST); if (!this.getCreator() || /pdf-lib/.test(this.getCreator())) this.setCreator(MADE); } catch (e) { } return sv.apply(this, arguments); }; }
      var J = window.jspdf && jspdf.jsPDF || window.jsPDF; if (J && J.API && J.API.events && !J.__ui) { J.__ui = 1; J.API.events.push(["initialized", function () { var s = this.setProperties; if (!s) return; s.call(this, { creator: MADE }); this.setProperties = this.setDocumentProperties = function (p) { return s.call(this, Object.assign({}, p, { creator: MADE })); }; }]); }
      var Z = window.JSZip && JSZip.prototype; if (Z && !Z.__ui) { Z.__ui = 1; var g = Z.generateAsync; Z.generateAsync = async function () { try { await office(this); } catch (e) { console.warn("credits", e); } return g.apply(this, arguments); }; }
    } catch (e) { console.warn("credits", e); } }
  async function office(z) { var C = z.file("[Content_Types].xml"), R = z.file("_rels/.rels"); if (!C || !R || !/(^|\n)(word|xl|ppt)\//.test(Object.keys(z.files).join("\n"))) return; var c = await C.async("string"), r = await R.async("string"), c0 = c;
    var NS = "http://schemas.openxmlformats.org/", part = function (f, type, rel, id) { if (c.indexOf("/" + f) < 0) c = c.replace("</Types>", '<Override PartName="/' + f + '" ContentType="' + type + '"/></Types>'); if (r.indexOf(f) < 0) r = r.replace("</Relationships>", '<Relationship Id="' + id + '" Type="' + rel + '" Target="' + f + '"/></Relationships>'); };
    var a = z.file("docProps/app.xml"), k = z.file("docProps/core.xml"), H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', app = "<Application>" + X(APP + ", " + HOST) + "</Application>", ds = "<dc:description>" + X(MADE) + "</dc:description>";
    if (a) { a = await a.async("string"); a = /<Application>/.test(a) ? a.replace(/<Application>[^<]*<\/Application>/, app) : a.replace("</Properties>", app + "</Properties>"); } else a = H + '<Properties xmlns="' + NS + 'officeDocument/2006/extended-properties">' + app + "</Properties>";
    if (k) { k = (await k.async("string")).replace(/>PptxGenJS</g, ">" + X(APP) + "<"); if (!/<dc:description/.test(k)) k = k.replace("</cp:coreProperties>", ds + "</cp:coreProperties>"); } else k = H + '<cp:coreProperties xmlns:cp="' + NS + 'package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/">' + ds + "</cp:coreProperties>";
    part("docProps/app.xml", "application/vnd.openxmlformats-officedocument.extended-properties+xml", NS + "officeDocument/2006/relationships/extended-properties", "uiApp"); part("docProps/core.xml", "application/vnd.openxmlformats-package.core-properties+xml", NS + "package/2006/relationships/metadata/core-properties", "uiCore");
    if (!/<\/Types>/.test(c)) c = c0; z.file("docProps/app.xml", a); z.file("docProps/core.xml", k); z.file("[Content_Types].xml", c); z.file("_rels/.rels", r); }
  patch(); document.addEventListener("load", function (e) { if (e.target && e.target.tagName === "SCRIPT") patch(); }, true); window.addEventListener("load", patch);
  window.UICredit = { apply: apply, cover: cover, app: APP, made: MADE };
})();
