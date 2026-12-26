const K = 'imls_kayit_v2';
// localStorage kapalı olabilir; oyun kayıtsız da çalışır.
export const kaydet = (s) => { try { localStorage.setItem(K, JSON.stringify(s)); } catch { /* yoksay */ } };
export const yukle = () => { try { const s = JSON.parse(localStorage.getItem(K)); return s && s.v === 2 ? s : null; } catch { return null; } };
export const sil = () => { try { localStorage.removeItem(K); } catch { /* yoksay */ } };
