// Générateur de QR code 100 % vectoriel (texte, URL, Wi-Fi, e-mail, téléphone).
#target illustrator
(function () {
    if (!app.documents.length) app.documents.add();
    var doc = app.activeDocument, MM = 2.834645669;
    // ===== Encodeur QR (mode octets, versions 1-40) — ES3 =====
    function qrEncode(texte, niveau) {
        var ECL = { L: 0, M: 1, Q: 2, H: 3 }, FORMAT = [1, 0, 3, 2], e = ECL[niveau];
        var ECC = [
            [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
            [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],
            [-1, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
            [-1, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30]];
        var BLOCS = [
            [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
            [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49],
            [-1, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68],
            [-1, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81]];

        // UTF-8
        var octets = [];
        for (var i = 0; i < texte.length; i++) {
            var c = texte.charCodeAt(i);
            if (c >= 0xD800 && c <= 0xDBFF && i + 1 < texte.length) { c = 0x10000 + ((c - 0xD800) << 10) + (texte.charCodeAt(++i) - 0xDC00); }
            if (c < 0x80) octets.push(c);
            else if (c < 0x800) octets.push(0xC0 | c >> 6, 0x80 | c & 63);
            else if (c < 0x10000) octets.push(0xE0 | c >> 12, 0x80 | c >> 6 & 63, 0x80 | c & 63);
            else octets.push(0xF0 | c >> 18, 0x80 | c >> 12 & 63, 0x80 | c >> 6 & 63, 0x80 | c & 63);
        }
        function rawModules(v) {
            var r = (16 * v + 128) * v + 64;
            if (v >= 2) { var na = Math.floor(v / 7) + 2; r -= (25 * na - 10) * na - 55; if (v >= 7) r -= 36; }
            return r;
        }
        function dataCodewords(v) { return Math.floor(rawModules(v) / 8) - ECC[e][v] * BLOCS[e][v]; }

        var ver = 0;
        for (var v = 1; v <= 40; v++) {
            if (4 + (v <= 9 ? 8 : 16) + 8 * octets.length <= dataCodewords(v) * 8) { ver = v; break; }
        }
        if (!ver) throw new Error("Texte trop long pour un QR code.");

        // Flux de bits
        var bits = [];
        function ajout(val, n) { for (var i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); }
        ajout(4, 4); ajout(octets.length, ver <= 9 ? 8 : 16);
        for (var i = 0; i < octets.length; i++) ajout(octets[i], 8);
        var cap = dataCodewords(ver) * 8;
        ajout(0, Math.min(4, cap - bits.length));
        ajout(0, (8 - bits.length % 8) % 8);
        for (var p = 0xEC; bits.length < cap; p ^= 0xEC ^ 0x11) ajout(p, 8);
        var data = [];
        for (var i = 0; i < bits.length; i += 8) { var b = 0; for (var j = 0; j < 8; j++) b = (b << 1) | bits[i + j]; data.push(b); }

        // Reed-Solomon
        function mul(x, y) { var z = 0; for (var i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z; }
        function diviseur(deg) {
            var r = []; for (var i = 0; i < deg - 1; i++) r.push(0); r.push(1);
            var root = 1;
            for (var i = 0; i < deg; i++) {
                for (var j = 0; j < r.length; j++) { r[j] = mul(r[j], root); if (j + 1 < r.length) r[j] ^= r[j + 1]; }
                root = mul(root, 2);
            }
            return r;
        }
        function reste(d, div) {
            var r = []; for (var i = 0; i < div.length; i++) r.push(0);
            for (var k = 0; k < d.length; k++) {
                var f = d[k] ^ r.shift(); r.push(0);
                for (var i = 0; i < r.length; i++) r[i] ^= mul(div[i], f);
            }
            return r;
        }
        var nb = BLOCS[e][ver], eccLen = ECC[e][ver], raw = Math.floor(rawModules(ver) / 8);
        var courts = nb - raw % nb, lgCourt = Math.floor(raw / nb), div = diviseur(eccLen), blocs = [], k = 0;
        for (var i = 0; i < nb; i++) {
            var lg = lgCourt - eccLen + (i < courts ? 0 : 1), dat = data.slice(k, k + lg); k += lg;
            var ec = reste(dat, div);
            if (i < courts) dat.push(0);
            blocs.push(dat.concat(ec));
        }
        var cw = [];
        for (var i = 0; i < blocs[0].length; i++)
            for (var j = 0; j < blocs.length; j++)
                if (i !== lgCourt - eccLen || j >= courts) cw.push(blocs[j][i]);

        // Matrice
        var n = ver * 4 + 17, M = [], F = [];
        for (var y = 0; y < n; y++) { M.push([]); F.push([]); for (var x = 0; x < n; x++) { M[y].push(false); F[y].push(false); } }
        function setF(x, y, d) { M[y][x] = d; F[y][x] = true; }
        for (var i = 0; i < n; i++) { setF(6, i, i % 2 === 0); setF(i, 6, i % 2 === 0); }
        function finder(cx, cy) {
            for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
                var d = Math.max(Math.abs(dx), Math.abs(dy)), xx = cx + dx, yy = cy + dy;
                if (xx >= 0 && xx < n && yy >= 0 && yy < n) setF(xx, yy, d !== 2 && d !== 4);
            }
        }
        finder(3, 3); finder(n - 4, 3); finder(3, n - 4);
        var pos = [];
        if (ver > 1) {
            var na = Math.floor(ver / 7) + 2, pas = ver === 32 ? 26 : Math.ceil((ver * 4 + 4) / (na * 2 - 2)) * 2;
            pos = [6];
            for (var q = n - 7; pos.length < na; q -= pas) pos.splice(1, 0, q);
        }
        for (var i = 0; i < pos.length; i++) for (var j = 0; j < pos.length; j++) {
            if ((i === 0 && j === 0) || (i === 0 && j === pos.length - 1) || (i === pos.length - 1 && j === 0)) continue;
            for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++)
                setF(pos[i] + dx, pos[j] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
        }
        function formatBits(mask) {
            var d = FORMAT[e] << 3 | mask, r = d;
            for (var i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
            var b = (d << 10 | r) ^ 0x5412;
            function g(i) { return ((b >>> i) & 1) !== 0; }
            for (var i = 0; i <= 5; i++) setF(8, i, g(i));
            setF(8, 7, g(6)); setF(8, 8, g(7)); setF(7, 8, g(8));
            for (var i = 9; i < 15; i++) setF(14 - i, 8, g(i));
            for (var i = 0; i < 8; i++) setF(n - 1 - i, 8, g(i));
            for (var i = 8; i < 15; i++) setF(8, n - 15 + i, g(i));
            setF(8, n - 8, true);
        }
        formatBits(0);
        if (ver >= 7) {
            var r = ver;
            for (var i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1F25);
            var vb = ver << 12 | r;
            for (var i = 0; i < 18; i++) {
                var bit = ((vb >>> i) & 1) !== 0, a = n - 11 + i % 3, bb = Math.floor(i / 3);
                setF(a, bb, bit); setF(bb, a, bit);
            }
        }
        var idx = 0;
        for (var droite = n - 1; droite >= 1; droite -= 2) {
            if (droite === 6) droite = 5;
            for (var vert = 0; vert < n; vert++) for (var j = 0; j < 2; j++) {
                var x = droite - j, monte = ((droite + 1) & 2) === 0, y = monte ? n - 1 - vert : vert;
                if (!F[y][x] && idx < cw.length * 8) { M[y][x] = ((cw[idx >>> 3] >>> (7 - (idx & 7))) & 1) !== 0; idx++; }
            }
        }
        function masque(m) {
            for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
                var inv;
                switch (m) {
                    case 0: inv = (x + y) % 2 === 0; break;
                    case 1: inv = y % 2 === 0; break;
                    case 2: inv = x % 3 === 0; break;
                    case 3: inv = (x + y) % 3 === 0; break;
                    case 4: inv = (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; break;
                    case 5: inv = x * y % 2 + x * y % 3 === 0; break;
                    case 6: inv = (x * y % 2 + x * y % 3) % 2 === 0; break;
                    default: inv = ((x + y) % 2 + x * y % 3) % 2 === 0;
                }
                if (inv && !F[y][x]) M[y][x] = !M[y][x];
            }
        }
        function penalite() {
            var p = 0, noirs = 0;
            for (var y = 0; y < n; y++) {
                var runH = 1, runV = 1;
                for (var x = 0; x < n; x++) {
                    if (M[y][x]) noirs++;
                    if (x > 0) {
                        if (M[y][x] === M[y][x - 1]) { runH++; if (runH === 5) p += 3; else if (runH > 5) p++; } else runH = 1;
                        if (M[x][y] === M[x - 1][y]) { runV++; if (runV === 5) p += 3; else if (runV > 5) p++; } else runV = 1;
                    }
                    if (x < n - 1 && y < n - 1 && M[y][x] === M[y][x + 1] && M[y][x] === M[y + 1][x] && M[y][x] === M[y + 1][x + 1]) p += 3;
                }
            }
            var t = n * n;
            p += Math.floor(Math.abs(noirs * 20 - t * 10) / t) * 10;
            return p;
        }
        var best = 0, bestP = Infinity;
        for (var m = 0; m < 8; m++) {
            masque(m); formatBits(m);
            var pp = penalite();
            if (pp < bestP) { bestP = pp; best = m; }
            masque(m);
        }
        masque(best); formatBits(best);
        return M;
    }
    // ===== fin encodeur =====

    var w = new Window("dialog", "Générateur de QR code");
    w.alignChildren = "fill";
    var gT = w.add("group"); gT.add("statictext", undefined, "Type :");
    var ddT = gT.add("dropdownlist", undefined, ["Texte / URL", "Wi-Fi", "E-mail", "Téléphone", "SMS"]); ddT.selection = 0;
    var aide = w.add("statictext", undefined, "Contenu :", { multiline: true }); aide.preferredSize = [360, 30];
    var eC = w.add("edittext", undefined, "https://", { multiline: true }); eC.preferredSize = [360, 60];
    var e2 = w.add("edittext", undefined, ""); e2.visible = false;
    var aides = [
        ["Contenu (texte ou adresse web) :", "https://", ""],
        ["Nom du réseau Wi-Fi (SSID) — mot de passe en dessous :", "MonWifi", "motdepasse"],
        ["Adresse e-mail — sujet en dessous :", "contact@exemple.fr", "Bonjour"],
        ["Numéro de téléphone :", "+33612345678", ""],
        ["Numéro — message en dessous :", "+33612345678", "Bonjour !"]];
    ddT.onChange = function () {
        var a = aides[ddT.selection.index]; aide.text = a[0]; eC.text = a[1]; e2.text = a[2];
        e2.visible = ddT.selection.index === 1 || ddT.selection.index === 2 || ddT.selection.index === 4;
    };
    var gO = w.add("group");
    gO.add("statictext", undefined, "Taille (mm) :"); var eS = gO.add("edittext", undefined, "30"); eS.characters = 5;
    gO.add("statictext", undefined, "Correction :");
    var ddE = gO.add("dropdownlist", undefined, ["L (7 %)", "M (15 %)", "Q (25 %)", "H (30 %, pour un logo au centre)"]); ddE.selection = 1;
    var cbFond = w.add("checkbox", undefined, "Fond blanc avec marge (zone calme)"); cbFond.value = true;
    var cbRond = w.add("checkbox", undefined, "Modules ronds (style)");
    var g = w.add("group"); g.alignment = "right";
    g.add("button", undefined, "Annuler", { name: "cancel" });
    g.add("button", undefined, "Créer", { name: "ok" });
    if (w.show() !== 1) return;

    function esc(s) { return s.replace(/([\;,:"])/g, "\\$1"); }
    var t = ddT.selection.index, contenu = eC.text;
    if (t === 1) contenu = "WIFI:T:WPA;S:" + esc(eC.text) + ";P:" + esc(e2.text) + ";;";
    else if (t === 2) contenu = "mailto:" + eC.text + (e2.text ? "?subject=" + encodeURIComponent(e2.text) : "");
    else if (t === 3) contenu = "tel:" + eC.text.replace(/\s/g, "");
    else if (t === 4) contenu = "SMSTO:" + eC.text.replace(/\s/g, "") + ":" + e2.text;
    if (!contenu) { alert("Contenu vide."); return; }

    var M;
    try { M = qrEncode(contenu, ["L", "M", "Q", "H"][ddE.selection.index]); } catch (e) { alert(e.message); return; }
    var n = M.length, marge = cbFond.value ? 4 : 0;
    var taille = (parseFloat(eS.text.replace(",", ".")) || 30) * MM, m = taille / (n + 2 * marge);

    var noir, blanc;
    if (doc.documentColorSpace === DocumentColorSpace.CMYK) { noir = new CMYKColor(); noir.black = 100; blanc = new CMYKColor(); }
    else { noir = new RGBColor(); blanc = new RGBColor(); blanc.red = blanc.green = blanc.blue = 255; }

    var ab = doc.artboards[doc.artboards.getActiveArtboardIndex()].artboardRect;
    var x0 = (ab[0] + ab[2]) / 2 - taille / 2, y0 = (ab[1] + ab[3]) / 2 + taille / 2;
    var grp = doc.activeLayer.groupItems.add(); grp.name = "QR code";
    if (cbFond.value) { var f = grp.pathItems.rectangle(y0, x0, taille, taille); f.fillColor = blanc; f.stroked = false; }
    var cp = grp.compoundPathItems.add(); cp.name = "Modules";
    for (var y = 0; y < n; y++) {
        var x = 0;
        while (x < n) {
            if (!M[y][x]) { x++; continue; }
            var top = y0 - (y + marge) * m, left = x0 + (x + marge) * m;
            if (cbRond.value) { cp.pathItems.ellipse(top, left, m, m); x++; continue; }
            var d = x; while (d < n && M[y][d]) d++;
            cp.pathItems.rectangle(top + 0.01, left, (d - x) * m, m + 0.02);
            x = d;
        }
    }
    cp.pathItems[0].fillColor = noir; cp.pathItems[0].stroked = false;
    for (var i = 0; i < cp.pathItems.length; i++) { cp.pathItems[i].fillColor = noir; cp.pathItems[i].stroked = false; }
    doc.selection = null; grp.selected = true;
    alert("QR code créé (version " + ((n - 17) / 4) + ", " + n + "×" + n + " modules).\nTestez-le avec votre téléphone avant impression !");
})();
