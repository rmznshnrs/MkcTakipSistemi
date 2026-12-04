"use client";

import { useRef, useState } from "react";
import { ApiHatasi, siparisler, type Siparis } from "@/lib/api";
import { tarihSaat } from "@/lib/bicim";

export const EN_BUYUK_DOSYA = 10 * 1024 * 1024;

export function boyutMetni(b: number) {
  return b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1024 / 1024).toLocaleString("tr-TR", { maximumFractionDigits: 1 })} MB`;
}

export default function SiparisDosyalari({ siparis: s, degisti }: { siparis: Siparis; degisti: () => void }) {
  const dosyalar = s.dosyalar ?? [];
  const girdi = useRef<HTMLInputElement>(null);
  const [hata, setHata] = useState("");
  const [bekliyor, setBekliyor] = useState(false);

  async function yukle(liste: FileList | null) {
    if (!liste?.length) return;
    setHata("");
    const buyuk = [...liste].find((d) => d.size > EN_BUYUK_DOSYA);
    if (buyuk) return setHata(`${buyuk.name} 10 MB'tan büyük.`);
    setBekliyor(true);
    try {
      for (const d of liste) await siparisler.dosyaYukle(s.id, d);
    } catch (err) {
      setHata(err instanceof ApiHatasi ? err.message : "Dosya yüklenemedi.");
    } finally {
      setBekliyor(false);
      if (girdi.current) girdi.current.value = "";
      degisti();
    }
  }

  async function sil(dosyaId: number, ad: string) {
    if (!confirm(`${ad} silinsin mi?`)) return;
    setHata("");
    try {
      await siparisler.dosyaSil(s.id, dosyaId);
    } catch (err) {
      setHata(err instanceof ApiHatasi ? err.message : "Silinemedi.");
    } finally {
      degisti();
    }
  }

  return (
    <div className="kutu form-dikey">
      <div className="bas-satir">
        <strong>Sipariş Dosyaları {dosyalar.length > 0 && <span className="rozet rozet--kucuk">{dosyalar.length}</span>}</strong>
        <label className={`btn btn--ikincil btn--kucuk${bekliyor ? " btn--pasif" : ""}`}>
          {bekliyor ? "Yükleniyor…" : "+ Dosya Yükle"}
          <input ref={girdi} type="file" multiple hidden disabled={bekliyor} onChange={(e) => yukle(e.target.files)} />
        </label>
      </div>
      {hata && <div className="mesaj mesaj--error" role="alert">{hata}</div>}
      {dosyalar.length === 0 ? (
        <p className="not">Dosya yok. Müşterinin sipariş formu, PDF veya Excel dosyası yüklenebilir (en fazla 10 MB).</p>
      ) : (
        <ul className="dosya-listesi">
          {dosyalar.map((d) => (
            <li key={d.id}>
              <a href={siparisler.dosyaAdresi(s.id, d.id)} target="_blank" rel="noopener">{d.ad}</a>
              <span className="not">{boyutMetni(d.boyut)} · {d.kullaniciAd} · {tarihSaat(d.yuklemeZamani)}</span>
              <button type="button" className="btn-kaldir" title="Sil" aria-label={`${d.ad} dosyasını sil`} onClick={() => sil(d.id, d.ad)}>×</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
