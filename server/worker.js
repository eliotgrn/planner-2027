/* Synchro du planner : Worker Cloudflare, base D1 liée sous le nom DB. Le site est sur GitHub Pages. */
const JOURS = 400, enc = new TextEncoder();
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
async function hache(mdp, sel, iter) {
  const k = await crypto.subtle.importKey("raw", enc.encode(mdp), "PBKDF2", false, ["deriveBits"]);
  return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc.encode(sel), iterations: iter }, k, 256));
}
const egal = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };

export default {
  async fetch(req, env) {
    const site = env.SITE || "https://eliotgrn.github.io";
    const H = { "access-control-allow-origin": site, "vary": "origin", "cache-control": "no-store", "content-type": "application/json; charset=utf-8" };
    const rep = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: H }), non = (err, s) => rep({ ok: false, err }, s);
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: { ...H, "access-control-allow-methods": "GET, POST", "access-control-allow-headers": "authorization, content-type", "access-control-max-age": "86400" } });
    if (req.headers.get("origin") !== site) return non("origine", 403);
    try {
      const u = new URL(req.url), q = (s, ...a) => env.DB.prepare(s).bind(...a), now = Date.now();
      const corps = req.method === "POST" ? await req.json().catch(() => ({})) : {};
      if (u.pathname === "/connexion" && req.method === "POST") {
        const email = String(corps.email || "").trim().toLowerCase(), mdp = String(corps.mdp || "").slice(0, 500), ip = req.headers.get("cf-connecting-ip") || "?";
        const es = await q("SELECT COUNT(*) AS n, SUM(ip = ?) AS moi FROM essais WHERE t > ?", ip, now - 9e5).first();
        if ((es.moi || 0) >= 10 || es.n >= 40) return non("trop", 429);
        const us = await q("SELECT id, hash, salt FROM users WHERE email = ?", email).first();
        const h = await hache(mdp, us ? us.salt : "x", +(env.ITER || 100000));
        if (!us || !egal(h, us.hash)) {
          await env.DB.batch([q("INSERT INTO essais (ip, t) VALUES (?, ?)", ip, now), q("DELETE FROM essais WHERE t < ?", now - 9e5)]);
          return non("identifiants", 401);
        }
        const cle = hex(crypto.getRandomValues(new Uint8Array(32)));
        await env.DB.batch([q("INSERT INTO sessions (token, uid, expire) VALUES (?, ?, ?)", cle, us.id, now + JOURS * 864e5), q("DELETE FROM sessions WHERE expire < ?", now)]);
        return rep({ ok: true, cle });
      }
      if (u.pathname === "/motdepasse" && req.method === "POST") {
        /* code à usage unique, enregistré haché et daté dans la table codes */
        const mdp = String(corps.mdp || ""), code = String(corps.code || "").toUpperCase().replace(/[^A-Z0-9]/g, ""), ip = req.headers.get("cf-connecting-ip") || "?";
        if (mdp.length < 8 || mdp.length > 500) return non("court", 400);
        const es = await q("SELECT COUNT(*) AS n, SUM(ip = ?) AS moi FROM essais WHERE t > ?", ip, now - 9e5).first();
        if ((es.moi || 0) >= 10 || es.n >= 40) return non("trop", 429);
        const h = hex(await crypto.subtle.digest("SHA-256", enc.encode(code)));
        const c = await q("DELETE FROM codes WHERE h = ? AND expire > ? RETURNING uid", h, now).first();
        if (!c) { await q("INSERT INTO essais (ip, t) VALUES (?, ?)", ip, now).run(); return non("code", 401); }
        const sel = hex(crypto.getRandomValues(new Uint8Array(16))), cle = hex(crypto.getRandomValues(new Uint8Array(32)));
        await env.DB.batch([q("UPDATE users SET hash = ?, salt = ? WHERE id = ?", await hache(mdp, sel, +(env.ITER || 100000)), sel, c.uid), q("INSERT INTO sessions (token, uid, expire) VALUES (?, ?, ?)", cle, c.uid, now + JOURS * 864e5)]);
        return rep({ ok: true, cle });
      }
      const cle = (req.headers.get("authorization") || "").replace(/^Bearer /, "");
      const s = /^[a-f0-9]{64}$/.test(cle) && await q("SELECT uid, expire FROM sessions WHERE token = ?", cle).first();
      if (!s || s.expire < now) return non("session", 401);
      if (u.pathname === "/deconnexion" && req.method === "POST") { await q("DELETE FROM sessions WHERE token = ?", cle).run(); return rep({ ok: true }); }
      if (u.pathname === "/sync" && req.method === "GET") {
        const r = await q("SELECT col, id, data, maj, del FROM items WHERE uid = ? AND maj > ? ORDER BY maj LIMIT 5000", s.uid, Math.max(0, (+u.searchParams.get("depuis") || 0) - 1e4)).all();
        return rep({ ok: true, items: r.results.map(x => ({ col: x.col, id: x.id, maj: x.maj, del: x.del ? 1 : 0, data: x.del ? null : JSON.parse(x.data) })) });
      }
      if (u.pathname === "/sync" && req.method === "POST") {
        /* chaque élément porte « vu », la version connue de l'appareil : refusé si une plus récente existe */
        const L = (Array.isArray(corps.items) ? corps.items.slice(0, 400) : []).filter(x => x && /^[A-Za-z0-9_\-]{1,60}$/.test(x.col) && /^[^\s\/]{1,120}$/.test(x.id) && JSON.stringify(x.data || null).length < 2e5);
        const F = L.map(x => ({ col: x.col, id: x.id, maj: Math.max(now, (+x.vu || 0) + 1) }));
        if (L.length) (await env.DB.batch(L.map((x, i) => q("INSERT INTO items (uid, col, id, data, maj, del) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (uid, col, id) DO UPDATE SET data = excluded.data, del = excluded.del, maj = excluded.maj WHERE items.maj <= ?",
          s.uid, x.col, x.id, x.data ? JSON.stringify(x.data) : null, F[i].maj, x.data ? 0 : 1, +x.vu || 0)))).forEach((r, i) => { F[i].ok = r.meta.changes > 0; });
        return rep({ ok: true, items: F });
      }
      return non("route", 404);
    } catch (e) { return non("serveur", 500); }
  }
};
