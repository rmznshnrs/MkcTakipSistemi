"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import Mesaj, { type MesajBilgisi } from "@/components/Mesaj";
import { ApiHatasi, PARA_BIRIMLERI, urunler, type ParaBirimi, type ParcaStok, type UrunAgaciSatiri, type UrunDetay } from "@/lib/api";
import AramaliSecim from "@/components/AramaliSecim";
import KurGirdi, { useTcmbKur } from "@/components/KurGirdi";
import SayiGirdi from "@/components/SayiGirdi";

const metin = (n: number | null | undefined) => (n == null ? "" : String(n));
const sayiYap = (s: string) => (s.trim() === "" ? null : Number(s.replace(",", ".")));

interface Props {
  urun: UrunDetay | null;
  parcalar: ParcaStok[];
  kaydedildi: (id: number, mesaj: string) => void;
}

export default function UrunFormu({ urun, parcalar, kaydedildi }: Props) {
  const [kod, setKod] = useState(urun?.kod ?? "");
  const [ad, setAd] = useState(urun?.ad ?? "");
  const [aciklama, setAciklama] = useState(urun?.aciklama ?? "");
  const [musteriKodu, setMusteriKodu] = useState(urun?.musteriUrunKodu ?? "");
  const [fiyat, setFiyat] = useState(metin(urun?.satisFiyati));
  const [kdv, setKdv] = useState(metin(urun?.kdvOrani));
  const [paraBirimi, setParaBirimi] = useState<ParaBirimi>(urun?.paraBirimi ?? "TRY");
  const [kur, setKur] = useState(metin(urun?.kur));
  const [agac, setAgac] = useState<UrunAgaciSatiri[]>(urun?.agac ?? []);
  const [yeniParca, setYeniParca] = useState("");
  const [yeniAdet, setYeniAdet] = useState("");
  const [satirHatasi, setSatirHatasi] = useState("");
  const [mesaj, setMesaj] = useState<MesajBilgisi | null>(null);
  const [bekliyor, setBekliyor] = useState(false);
  const tcmb = useTcmbKur(paraBirimi, kur, setKur);

  function satirEkle() {
    setSatirHatasi("");
    const adet = Number(yeniAdet);
    const p = parcalar.find((x) => String(x.id) === yeniParca);
    if (!p) return setSatirHatasi("Parça seçin.");
    if (!Number.isInteger(adet) || adet < 1) return setSatirHatasi("Adet en az 1 olmalı.");
    if (agac.some((s) => s.parcaId === p.id)) return setSatirHatasi(`${p.kod} zaten ağaçta; adedini satırdan değiştirin.`);
    setAgac([
      ...agac,
      { parcaId: p.id, parcaKod: p.kod, parcaAd: p.ad, adet, kullanilabilirStok: p.kullanilabilirStok, minAltinda: p.minAltinda },
    ].sort((a, b) => a.parcaKod.localeCompare(b.parcaKod)));
    setYeniParca("");
    setYeniAdet("");
  }

  function adetDegistir(parcaId: number, deger: string) {
    setAgac(agac.map((s) => (s.parcaId === parcaId ? { ...s, adet: Number(deger) } : s)));
  }

  async function kaydet(e: FormEvent) {
    e.preventDefault();
    setMesaj(null);
    if (agac.some((s) => !Number.isInteger(s.adet) || s.adet < 1)) {
      return setMesaj({ tur: "error", metin: "Adet en az 1 olmalı." });
    }
    setBekliyor(true);
    try {
      const sayilar = [fiyat, kdv, kur].map(sayiYap);
      if (sayilar.some((n) => n !== null && (Number.isNaN(n) || n < 0))) {
        setBekliyor(false);
        return setMesaj({ tur: "error", metin: "Fiyat, KDV ve kur sayı olmalı." });
      }
      const [satisFiyati, kdvOrani, kurDegeri] = sayilar;
      const bilgi = {
        kod: kod.trim(), ad: ad.trim(), aciklama: aciklama.trim(), musteriUrunKodu: musteriKodu.trim(),
        satisFiyati, kdvOrani, paraBirimi, kur: paraBirimi === "TRY" ? null : kurDegeri,
      };
      const kayitli = urun ? await urunler.guncelle(urun.id, bilgi) : await urunler.olustur(bilgi);
      await urunler.agacKaydet(kayitli.id, agac.map((s) => ({ parcaId: s.parcaId, adet: s.adet })));
      kaydedildi(kayitli.id, `${kayitli.kod} kaydedildi.`);
    } catch (err) {
      setMesaj({ tur: "error", metin: err instanceof ApiHatasi ? err.message : "Kaydedilemedi." });
    } finally {
      setBekliyor(false);
    }
  }

  return (
    <form className="form-dikey" onSubmit={kaydet}>
      <h2>{urun ? `${urun.ad} – düzenle` : "Yeni ürün"}</h2>
      <Mesaj mesaj={mesaj} />
      <div className="izgara-urun">
        <div className="alan">
          <label htmlFor="ad">Ürün adı</label>
          <input id="ad" className="girdi girdi--vurgulu" required maxLength={200} value={ad} onChange={(e) => setAd(e.target.value)} />
        </div>
        <div className="alan">
          <label htmlFor="kod">Ürün kodu</label>
          <input id="kod" className="girdi girdi--mono" required maxLength={50} value={kod} onChange={(e) => setKod(e.target.value)} />
        </div>
      </div>
      <div className="alan">
        <label htmlFor="urun-aciklama">Açıklama</label>
        <textarea id="urun-aciklama" className="girdi girdi--cok-satir" rows={2} maxLength={500} value={aciklama}
          onChange={(e) => setAciklama(e.target.value)} />
      </div>
      <div className="izgara-urun-fiyat">
        <div className="alan">
          <label htmlFor="musteri-kodu">Müşteri ürün kodu</label>
          <input id="musteri-kodu" className="girdi girdi--mono" maxLength={100} value={musteriKodu} onChange={(e) => setMusteriKodu(e.target.value)} />
        </div>
        <div className="alan">
          <label htmlFor="satis-fiyati">Satış fiyatı</label>
          <input id="satis-fiyati" className="girdi" inputMode="decimal" value={fiyat} onChange={(e) => setFiyat(e.target.value)} />
        </div>
        <div className="alan">
          <label htmlFor="para-birimi">Para birimi</label>
          <select id="para-birimi" className="girdi" value={paraBirimi} onChange={(e) => {
            const birim = e.target.value as ParaBirimi;
            setParaBirimi(birim);
            setKur("");
            tcmb.getir(birim);
          }}>
            {PARA_BIRIMLERI.map((p) => <option key={p} value={p}>{p === "TRY" ? "TL" : p}</option>)}
          </select>
        </div>
        {paraBirimi !== "TRY" && (
          <KurGirdi id="urun-kur" birim={paraBirimi} value={kur} onChange={setKur} kur={tcmb} />
        )}
        <div className="alan">
          <label htmlFor="kdv-orani">KDV oranı (%)</label>
          <input id="kdv-orani" className="girdi" inputMode="decimal" value={kdv} onChange={(e) => setKdv(e.target.value)} />
        </div>
      </div>

      <h3>Ürün ağacı</h3>

      <div className="satir-ekle satir-ekle--alt">
        <div className="alan girdi--esnek">
          <label htmlFor="parca-ekle">Parça ekle</label>
          <AramaliSecim id="parca-ekle" value={yeniParca} onChange={setYeniParca} placeholder="Parça adı veya kodu yazın"
            secenekler={parcalar.filter((p) => !agac.some((s) => s.parcaId === p.id)).map((p) => ({ deger: String(p.id), etiket: p.kod, alt: p.ad }))} />
          {satirHatasi && <span className="hata">{satirHatasi}</span>}
        </div>
        <div className="alan alan--adet">
          <label htmlFor="parca-adet">Adet</label>
          <SayiGirdi
            id="parca-adet"
            min={1}
            value={yeniAdet}
            onChange={setYeniAdet}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                satirEkle();
              }
            }}
          />
        </div>
        <button type="button" className="btn btn--ikincil" onClick={satirEkle}>Ekle</button>
      </div>

      <div className="tablo-kap">
        <table className="tablo tablo--sik">
          <thead>
            <tr>
              <th>Parça</th>
              <th>Parça kodu</th>
              <th className="sutun-adet">Adet / ürün</th>
              <th className="sag">Stokta</th>
              <th className="sutun-ikon"><span className="gorunmez">Kaldır</span></th>
            </tr>
          </thead>
          <tbody>
            {agac.length === 0 && (
              <tr className="bos"><td colSpan={5}>Ürün ağacı boş.</td></tr>
            )}
            {agac.map((s) => (
              <tr key={s.parcaId}>
                <td>{s.parcaAd}</td>
                <td className="mono">{s.parcaKod}</td>
                <td>
                  <SayiGirdi min={1} kucuk aria-label={`${s.parcaKod} adet`}
                    value={Number.isNaN(s.adet) ? "" : s.adet} onChange={(v) => adetDegistir(s.parcaId, v)} />
                </td>
                <td className={`sag${s.minAltinda ? " uyari-metin" : ""}`}>{s.kullanilabilirStok}</td>
                <td>
                  <button
                    type="button"
                    className="btn-kaldir"
                    title="Kaldır"
                    aria-label={`${s.parcaKod} satırını kaldır`}
                    onClick={() => setAgac(agac.filter((x) => x.parcaId !== s.parcaId))}
                  >
                    ×
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="kart-alt">
        <span />
        <div className="dugme-grup">
          {urun && <Link href={`/urunler?urun=${urun.id}`} className="btn btn--ikincil">Vazgeç</Link>}
          <button type="submit" className="btn" disabled={bekliyor}>Kaydet</button>
        </div>
      </div>
    </form>
  );
}
