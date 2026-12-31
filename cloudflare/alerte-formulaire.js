const SITES = ["https://tommartin-golf.fr", "https://www.tommartin-golf.fr", "https://tommartin-golf.pages.dev"];
const court = (v, n) => String(v ?? "").trim().slice(0, n);
const ligne = (v, n) => court(v, n).replace(/[\r\n]+/g, " ");
export default {
  async fetch(request, env) {
    const origine = request.headers.get("Origin") || "";
    if (!SITES.includes(origine)) return new Response("Interdit", { status: 403 });
    const entetes = { "Access-Control-Allow-Origin": origine, "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Allow-Methods": "POST", "Vary": "Origin" };
    const rep = (ok, status) => Response.json({ success: ok }, { status, headers: entetes });
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: entetes });
    if (request.method !== "POST") return rep(false, 405);
    let p;
    try { p = JSON.parse((await request.text()).slice(0, 10000)); } catch { return rep(false, 400); }
    const nom = ligne(p?.nom, 120), mail = ligne(p?.email, 200), ent = ligne(p?.entreprise, 160);
    if (!nom || !/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(mail)) return rep(false, 400);
    const texte = ["Objet : " + (ligne(p.formule, 120) || "-"), "Nom : " + nom, "Entreprise : " + (ent || "-"), "E-mail : " + mail, "Téléphone : " + (ligne(p.telephone, 30) || "-"), "", court(p.message, 2000) || "(pas de message)", "", "Réponds à cet e-mail pour écrire directement à la personne."].join("\n");
    try {
      await env.EMAIL.send({ to: "tommartin.golf@gmail.com", from: { email: "site@tommartin-golf.fr", name: "Site tommartin-golf.fr" }, replyTo: mail, subject: "Nouveau message sur ton site : " + nom + (ent ? " (" + ent + ")" : ""), text: texte });
      return rep(true, 200);
    } catch (e) {
      console.error(e?.code, e?.message);
      return rep(false, 502);
    }
  }
};
