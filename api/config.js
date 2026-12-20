// Tarayıcının ihtiyaç duyduğu herkese açık Supabase değerleri.
// (URL ve anon anahtar gizli değildir; erişimi satır düzeyinde güvenlik kuralları sınırlar.)
module.exports = function handler(req, res) {
  res.setHeader("Cache-Control", "public, max-age=300");
  res.status(200).json({
    supabaseUrl: process.env.SUPABASE_URL || "",
    supabaseAnonKey: process.env.SUPABASE_ANON_KEY || "",
  });
};
