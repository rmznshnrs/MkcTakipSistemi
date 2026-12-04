"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import Mesaj, { type MesajBilgisi } from "@/components/Mesaj";
import { useAdminMi } from "@/components/Oturum";
import { ApiHatasi, hurdaAdi, uretim, type HurdaKaydi } from "@/lib/api";
import { icerir, tarihSaat } from "@/lib/bicim";
import { useVeri } from "@/lib/kancalar";
import { seriAdresi } from "@/lib/adres";

export default function HurdaListesi({ aranan, degisti }: { aranan: string; degisti?: () => void }) {
  const admin = useAdminMi();
  const { veri: liste, hata, yenile } = useVeri(() => uretim.hurdalar(), []);
  const [acik, setAcik] = useState<number | null>(null);
  const [mesaj, setMesaj] = useState<MesajBilgisi | null>(null);
  const gorunen = (liste ?? []).filter((h) =>
    icerir(`${h.seriNo} ${h.urunKod} ${h.urunAd} ${h.aciklama} ${h.geriAlmaAciklama ?? ""}`, aranan));
  const sutun = admin ? 8 : 7;

  return (
    <>
      {mesaj && <div className="panel-ic"><Mesaj mesaj={mesaj} /></div>}
      <table className="tablo">
        <thead>
          <tr>
            <th>Seri No</th>
            <th>Ürün</th>
            <th>Tür</th>
            <th>Açıklama</th>
            <th>Tarih</th>
            <th>İşlemi Yapan</th>
            <th>Durum</th>
            {admin && <th />}
          </tr>
        </thead>
        <tbody>
          {hata && <tr className="bos"><td colSpan={sutun}>{hata}</td></tr>}
          {liste === null && !hata && <tr className="bos"><td colSpan={sutun}>Yükleniyor…</td></tr>}
          {liste && gorunen.length === 0 && (
            <tr className="bos"><td colSpan={sutun}>{aranan ? "Sonuç yok." : "Kayıp ya da hurda kaydı yok."}</td></tr>
          )}
          {gorunen.map((h) => {
            const geriAlindi = h.geriAlmaZamani !== null;
            const anahtar = geriAlindi ? `${h.uretimId}-${h.geriAlmaZamani}` : `${h.uretimId}`;
            return (
              <HurdaSatiri
                key={anahtar}
                h={h}
                admin={admin}
                acik={!geriAlindi && acik === h.uretimId}
                ac={() => setAcik(acik === h.uretimId ? null : h.uretimId)}
                sutun={sutun}
                geriAlindi={(k) => {
                  setAcik(null);
                  setMesaj({ tur: "success", metin: `${k.seriNo} depoya geri alındı.` });
                  yenile();
                  degisti?.();
                }}
              />
            );
          })}
        </tbody>
      </table>
    </>
  );
}

function HurdaSatiri({ h, admin, acik, ac, sutun, geriAlindi }: {
  h: HurdaKaydi;
  admin: boolean;
  acik: boolean;
  ac: () => void;
  sutun: number;
  geriAlindi: (k: HurdaKaydi) => void;
}) {
  const [aciklama, setAciklama] = useState("");
  const [hata, setHata] = useState("");
  const [bekliyor, setBekliyor] = useState(false);
  const alindi = h.geriAlmaZamani !== null;

  async function kaydet(e: FormEvent) {
    e.preventDefault();
    setHata("");
    setBekliyor(true);
    try {
      geriAlindi(await uretim.hurdaGeriAl(h.uretimId, aciklama.trim()));
    } catch (err) {
      setHata(err instanceof ApiHatasi ? err.message : "Geri alınamadı.");
    } finally {
      setBekliyor(false);
    }
  }

  return (
    <>
      <tr className={alindi ? "soluk-satir" : undefined}>
        <td className="mono"><Link href={seriAdresi(h.seriNo)}>{h.seriNo}</Link></td>
        <td>{h.urunAd} <span className="mono yardim">{h.urunKod}</span></td>
        <td>{hurdaAdi(h.tur)}</td>
        <td>{h.aciklama}</td>
        <td className="hucre-dar">{tarihSaat(h.zaman)}</td>
        <td>{h.kullaniciAd}</td>
        <td>
          {alindi ? (
            <>
              <span className="rozet rozet--kucuk rozet--basari">Depoya geri alındı</span>
              <div className="not">{tarihSaat(h.geriAlmaZamani!)} · {h.geriAlanAd} · {h.geriAlmaAciklama}</div>
            </>
          ) : (
            <span className="rozet rozet--kucuk rozet--hata">Stok dışı</span>
          )}
        </td>
        {admin && (
          <td className="sag">
            {!alindi && (
              <button type="button" className="btn-baglanti" aria-expanded={acik} onClick={ac}>Geri Al</button>
            )}
          </td>
        )}
      </tr>
      {acik && (
        <tr className="acilan-satir">
          <td colSpan={sutun}>
            <form className="hurda-form" onSubmit={kaydet}>
              <div className="alan girdi--esnek">
                <label htmlFor={`geri-al-${h.uretimId}`}>{h.seriNo} neden geri alınıyor?</label>
                <input id={`geri-al-${h.uretimId}`} className="girdi" required maxLength={500} autoFocus
                  value={aciklama} onChange={(e) => setAciklama(e.target.value)} />
              </div>
              <button type="submit" className="btn btn--kucuk" disabled={bekliyor || !aciklama.trim()}>Depoya Geri Al</button>
            </form>
            {hata && <div className="mesaj mesaj--error" role="alert">{hata}</div>}
          </td>
        </tr>
      )}
    </>
  );
}
