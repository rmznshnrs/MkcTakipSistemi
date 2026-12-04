"use client";

import { useEffect, useRef, useState } from "react";
import { ApiHatasi, kurlar, type ParaBirimi } from "@/lib/api";
import { tarih } from "@/lib/bicim";

export function useTcmbKur(birim: ParaBirimi, kur: string, setKur: (metin: string) => void) {
  const [not, setNot] = useState<{ metin: string; hata: boolean } | null>(null);
  const sira = useRef(0);

  async function getir(b: ParaBirimi) {
    const no = ++sira.current;
    if (b === "TRY") return setNot(null);
    setNot({ metin: "Merkez Bankası kuru alınıyor…", hata: false });
    try {
      const k = await kurlar();
      const deger = k.kurlar[b];
      if (no !== sira.current) return;
      if (deger === undefined) return setNot({ metin: `${b} kuru bulunamadı, elle girin.`, hata: true });
      setKur(String(deger).replace(".", ","));
      setNot({ metin: `Merkez Bankası döviz satış kuru · ${tarih(k.tarih)}`, hata: false });
    } catch (err) {
      if (no === sira.current) setNot({ metin: err instanceof ApiHatasi ? err.message : "Kur alınamadı, elle girin.", hata: true });
    }
  }

  const ilk = useRef({ birim, kur, getir });
  useEffect(() => {
    if (ilk.current.birim !== "TRY" && !ilk.current.kur.trim()) ilk.current.getir(ilk.current.birim);
  }, []);

  return { not, getir, temizle: () => { sira.current++; setNot(null); } };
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
      <label htmlFor={id}>Kur (TL)</label>
      <input id={id} className="girdi" inputMode="decimal" value={value} placeholder={`1 ${birim} kaç TL`}
        onChange={(e) => { kur.temizle(); onChange(e.target.value); }} />
      {kur.not && <span className={kur.not.hata ? "not not--hata" : "not"}>{kur.not.metin}</span>}
    </div>
  );
}
