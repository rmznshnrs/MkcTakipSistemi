"use client";

import { useState } from "react";
import { ApiHatasi } from "@/lib/api";

export default function KullanimIslemleri({ ad, aktif, silinebilir, uyari, aktiflik, sil, degisti }: {
  ad: string;
  aktif: boolean;
  silinebilir: boolean;
  uyari?: string;
  aktiflik: (aktif: boolean) => Promise<unknown>;
  sil: () => Promise<unknown>;
  degisti: (mesaj: string) => void;
}) {
  const [hata, setHata] = useState("");
  const [bekliyor, setBekliyor] = useState(false);

  async function yap(soru: string, is: () => Promise<unknown>, mesaj: string) {
    if (!window.confirm(soru)) return;
    setHata("");
    setBekliyor(true);
    try {
      await is();
      degisti(mesaj);
    } catch (err) {
      setHata(err instanceof ApiHatasi ? err.message : "İşlem yapılamadı.");
    } finally {
      setBekliyor(false);
    }
  }

  return (
    <div className="kullanim-islemleri">
      {aktif ? (
        <button type="button" className="btn btn--ikincil btn--kucuk" disabled={bekliyor}
          onClick={() => yap(`${ad} kullanımdan kaldırılsın mı?${uyari ? `\n\n${uyari}` : ""}\n\nKayıt ve geçmişi silinmez, yeni işlerde seçilemez.`,
            () => aktiflik(false), `${ad} kullanımdan kaldırıldı.`)}>
          Kullanımdan Kaldır
        </button>
      ) : (
        <button type="button" className="btn btn--ikincil btn--kucuk" disabled={bekliyor}
          onClick={() => yap(`${ad} tekrar kullanıma alınsın mı?`, () => aktiflik(true), `${ad} tekrar kullanıma alındı.`)}>
          Tekrar Kullanıma Al
        </button>
      )}
      {silinebilir && (
        <button type="button" className="btn btn--geri btn--kucuk" disabled={bekliyor}
          onClick={() => yap(`${ad} tamamen silinsin mi? Bu geri alınamaz.`, sil, `${ad} silindi.`)}>
          Sil
        </button>
      )}
      {hata && <span className="hata">{hata}</span>}
    </div>
  );
}
