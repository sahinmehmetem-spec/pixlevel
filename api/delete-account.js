// Hesabı ve tüm verilerini kalıcı olarak siler (Vercel, Node 18+).
// Yalnızca geçerli oturum belirteci olan kullanıcı kendi hesabını silebilir.
// reports tablosu auth.users'a "on delete cascade" ile bağlı olduğundan raporlar da silinir.

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ hata: "yontem" });

  const URL_ = process.env.SUPABASE_URL;
  const ANON = process.env.SUPABASE_ANON_KEY;
  const SERVICE = process.env.SUPABASE_SERVICE_KEY;
  if (!URL_ || !ANON || !SERVICE) return res.status(500).json({ hata: "yapilandirma" });

  const svc = { apikey: SERVICE };
  if (String(SERVICE).startsWith("eyJ")) svc.Authorization = `Bearer ${SERVICE}`;

  const auth = String(req.headers.authorization || "");
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!token) return res.status(401).json({ hata: "yetki" });

  try {
    const who = await fetch(`${URL_}/auth/v1/user`, {
      headers: { apikey: ANON, Authorization: `Bearer ${token}` },
    });
    if (!who.ok) return res.status(401).json({ hata: "yetki" });
    const user = await who.json();
    if (!user || !user.id) return res.status(401).json({ hata: "yetki" });

    const del = await fetch(`${URL_}/auth/v1/admin/users/${encodeURIComponent(user.id)}`, {
      method: "DELETE",
      headers: svc,
    });
    if (!del.ok) {
      console.error("Hesap silme hatası:", del.status);
      return res.status(502).json({ hata: "silme" });
    }

    // Günlük kullanım sayacı satırları (en iyi çaba; başarısız olursa hesap yine silinmiştir).
    await fetch(`${URL_}/rest/v1/usage?k=eq.${encodeURIComponent("u:" + user.id)}`, {
      method: "DELETE",
      headers: svc,
    }).catch(() => {});

    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error("Hesap silme istisnası:", e.message);
    return res.status(502).json({ hata: "silme" });
  }
};
