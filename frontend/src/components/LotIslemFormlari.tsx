"use client";

import { useState, type FormEvent } from "react";
import { ApiHatasi, stok, type DuzeltmeTuru, type Lot } from "@/lib/api";
import SayiGirdi from "./SayiGirdi";

const TURLER: { deger: DuzeltmeTuru; ad: string }[] = [
  { deger: "SayimFarki", ad: "Sayım farkı" },
  { deger: "Fire", ad: "Fire" },
  { deger: "Diger", ad: "Diğer" },
];

type Ozellik = { lot: Lot; kapat: () => void; kaydedildi: (mesaj: string) => void };

async function calistir(is: () => Promise<string>, kaydedildi: (m: string) => void, setHata: (h: string) => void,
                        setBekliyor: (b: boolean) => void) {
  setHata("");
  setBekliyor(true);
  try {
    kaydedildi(await is());
  } catch (err) {
    setHata(err instanceof ApiHatasi ? err.message : "Kaydedilemedi.");
    setBekliyor(false);
  }
}

export function AdetDuzeltFormu({ lot, kapat, kaydedildi }: Ozellik) {
  const [miktar, setMiktar] = useState("");
  const [yon, setYon] = useState<"dus" | "ekle">("dus");
  const [tur, setTur] = useState<DuzeltmeTuru>("SayimFarki");
  const [aciklama, setAciklama] = useState("");
  const [hata, setHata] = useState("");
  const [bekliyor, setBekliyor] = useState(false);

  function kaydet(e: FormEvent) {
    e.preventDefault();
    const adet = Number(miktar);
    if (!Number.isInteger(adet) || adet < 1) return setHata("Adet en az 1 olmalı.");
    if (yon === "dus" && adet > lot.kalanAdet) return setHata(`Bu lotta yalnız ${lot.kalanAdet} adet var.`);
    const m = yon === "dus" ? -adet : adet;
    if (!window.confirm(`${lot.lotNo}: ${lot.kalanAdet} → ${lot.kalanAdet + m} olsun mu?`)) return;
    calistir(async () => {
      const s = await stok.duzelt({ stokLotuId: lot.id, miktar: m, tur, aciklama: aciklama.trim() });
      return `${s.lotNo} kaydedildi.`;
    }, kaydedildi, setHata, setBekliyor);
  }

  return (
    <form className="hatali-form" onSubmit={kaydet}>
      <strong>{lot.lotNo} · Stok Düzeltme</strong>
      <span className="yardim">Şu an {lot.kalanAdet} adet</span>
      <div className="izgara-form">
        <div className="alan">
          <label htmlFor={`yon-${lot.id}`}>İşlem</label>
          <select id={`yon-${lot.id}`} className="girdi" value={yon} onChange={(e) => setYon(e.target.value as "dus" | "ekle")}>
            <option value="dus">Stoktan düş</option>
            <option value="ekle">Stoğa ekle</option>
          </select>
        </div>
        <div className="alan">
          <label htmlFor={`miktar-${lot.id}`}>Adet</label>
          <SayiGirdi id={`miktar-${lot.id}`} min={1} max={yon === "dus" ? lot.kalanAdet : undefined} required value={miktar} onChange={setMiktar} />
        </div>
        <div className="alan">
          <label htmlFor={`tur-${lot.id}`}>Neden</label>
          <select id={`tur-${lot.id}`} className="girdi" value={tur} onChange={(e) => setTur(e.target.value as DuzeltmeTuru)}>
            {TURLER.map((t) => <option key={t.deger} value={t.deger}>{t.ad}</option>)}
          </select>
        </div>
        <div className="alan">
          <label htmlFor={`duzelt-aciklama-${lot.id}`}>Açıklama</label>
          <input id={`duzelt-aciklama-${lot.id}`} className="girdi" required maxLength={500} value={aciklama} onChange={(e) => setAciklama(e.target.value)} />
        </div>
      </div>
      {hata && <span className="hata">{hata}</span>}
      <div className="dugme-grup">
        <button type="button" className="btn btn--ikincil btn--kucuk" onClick={kapat}>Vazgeç</button>
        <button type="submit" className="btn btn--geri btn--kucuk" disabled={bekliyor}>Kaydet</button>
      </div>
    </form>
  );
}
