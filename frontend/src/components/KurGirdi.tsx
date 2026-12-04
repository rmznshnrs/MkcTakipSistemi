"use client";

import { useState } from "react";
import { ApiHatasi, kurlar, type Kurlar, type ParaBirimi } from "@/lib/api";
import { tarih } from "@/lib/bicim";

let bekleyen: Promise<Kurlar> | null = null;

function tcmbKurlari() {
  bekleyen ??= kurlar().catch((e) => {
    bekleyen = null;
    throw e;
  });
  return bekleyen;
}

export async function tcmbKuru(birim: ParaBirimi) {
  const k = await tcmbKurlari();
  const deger = k.kurlar[birim];
  if (deger === undefined) throw new ApiHatasi(0, `${birim} kuru bulunamadı.`);
  return { metin: String(deger).replace(".", ","), tarih: k.tarih };
}

export function useTcmbKur(setKur: (metin: string) => void) {
  const [durum, setDurum] = useState<{ not: string; hata: boolean } | null>(null);
  const [bekliyor, setBekliyor] = useState(false);

  async function getir(birim: ParaBirimi) {
    if (birim === "TRY") return setDurum(null);
    setBekliyor(true);
    try {
      const k = await tcmbKuru(birim);
      setKur(k.metin);
      setDurum({ not: `Merkez Bankası döviz satış kuru · ${tarih(k.tarih)}`, hata: false });
    } catch (err) {
      setDurum({ not: err instanceof ApiHatasi ? err.message : "Kur alınamadı, elle girin.", hata: true });
    } finally {
      setBekliyor(false);
    }
  }

  return { durum, bekliyor, getir, temizle: () => setDurum(null) };
}

export default function KurGirdi({ id, birim, value, onChange, kur }: {
  id: string;
  birim: ParaBirimi;
  value: string;
  onChange: (metin: string) => void;
  kur: ReturnType<typeof useTcmbKur>;
}) {
  return (
    <div className="alan">
      <div className="bas-satir">
        <label htmlFor={id}>Kur (TL)</label>
        <button type="button" className="btn-baglanti kur-getir" disabled={kur.bekliyor} onClick={() => kur.getir(birim)}>
          {kur.bekliyor ? "Alınıyor…" : "Güncel kur"}
        </button>
      </div>
      <input id={id} className="girdi" inputMode="decimal" value={value} placeholder={`1 ${birim} kaç TL`}
        onChange={(e) => { kur.temizle(); onChange(e.target.value); }} />
      {kur.durum && <span className={kur.durum.hata ? "not not--hata" : "not"}>{kur.durum.not}</span>}
    </div>
  );
}
