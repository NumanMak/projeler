const K = 'imls_kayit_v1';

// localStorage kapalı olabilir (özel pencere vb.); oyun kayıtsız da çalışır.
export const kaydet = (s) => { try { localStorage.setItem(K, JSON.stringify(s)); } catch { /* yoksay */ } };
export const yukle = () => { try { const t = localStorage.getItem(K); return t ? JSON.parse(t) : null; } catch { return null; } };
export const sil = () => { try { localStorage.removeItem(K); } catch { /* yoksay */ } };
