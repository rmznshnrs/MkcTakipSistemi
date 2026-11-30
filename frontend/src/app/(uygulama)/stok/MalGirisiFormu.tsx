"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import Mesaj, { type MesajBilgisi } from "@/components/Mesaj";
import NumaraUyarisi, { useNumaraKontrol } from "@/components/NumaraUyarisi";
import SayiGirdi from "@/components/SayiGirdi";
import SecimVeyaYeni from "@/components/SecimVeyaYeni";
import { ApiHatasi, stok, tedarikciler, type ParcaStok } from "@/lib/api";
import { bugun } from "@/lib/bicim";
import { numaraAyikla } from "@/lib/gs1";
import { useVeri } from "@/lib/kancalar";

const bosForm = (tedarikci = "", parcaId = "") => ({ parcaId, tedarikci, lotNo: "", adet: "", siparisTarihi: bugun(), siparisNo: "" });

export default function MalGirisiFormu({ parcalar, kaydedildi, tedarikci, parcaId, baslik = "Mal Girişi", formsuz = false, kapat }: {
  parcalar: ParcaStok[];
  kaydedildi: (mesaj: string) => void;
  tedarikci?: string;
  parcaId?: number;
  baslik?: string;
  formsuz?: boolean;
  kapat?: () => void;
}) {
  const { veri: tedarikciListesi, yenile: tedarikcileriYenile } = useVeri(() => tedarikciler(), []);
  const [form, setForm] = useState(() => bosForm(tedarikci, parcaId ? String(parcaId) : ""));
  const [mesaj, setMesaj] = useState<MesajBilgisi | null>(null);
  const [sonLot, setSonLot] = useState<string | null>(null);
  const [bekliyor, setBekliyor] = useState(false);
  const lotUyarisi = useNumaraKontrol("lot", form.lotNo);
  const onek = formsuz ? `mg${parcaId ?? ""}-` : "";

  const alan = (ad: keyof ReturnType<typeof bosForm>) => ({
    id: onek + ad,
    value: form[ad],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [ad]: e.target.value }),
  });

  async function kaydet(e?: FormEvent) {
    e?.preventDefault();
    setMesaj(null);
    setSonLot(null);
    if (!form.parcaId || !form.tedarikci.trim() || !form.lotNo.trim() || !(Number(form.adet) >= 1) || !form.siparisTarihi)
      return setMesaj({ tur: "error", metin: "Parça, tedarikçi, lot no, adet ve sipariş tarihini girin." });
    if (lotUyarisi) return setMesaj({ tur: "error", metin: lotUyarisi });
    setBekliyor(true);
    try {
      const s = await stok.giris({
        parcaId: Number(form.parcaId),
        tedarikciAdi: form.tedarikci.trim(),
        lotNo: numaraAyikla(form.lotNo, "lot"),
        adet: Number(form.adet),
        siparisTarihi: form.siparisTarihi,
        siparisNo: form.siparisNo.trim(),
      });
      const ek = s.sirayaGirenler?.length ? ` Parça geldiği için üretim sırasına girenler: ${s.sirayaGirenler.join(", ")}.` : "";
      setMesaj({ tur: "success", metin: `${s.lot.lotNo} kaydedildi.${ek}` });
      setSonLot(s.lot.lotNo);
      setForm({ ...bosForm(form.tedarikci), parcaId: form.parcaId, siparisTarihi: form.siparisTarihi });
      if (s.yeniTedarikci) tedarikcileriYenile();
      kaydedildi(`${s.lot.lotNo} kaydedildi.${ek}`);
    } catch (err) {
      setMesaj({ tur: "error", metin: err instanceof ApiHatasi ? err.message : "Kaydedilemedi." });
    } finally {
      setBekliyor(false);
    }
  }

  const icerik = (
    <>
      <Mesaj mesaj={mesaj} />
      {sonLot && !formsuz && (
        <div>
          <Link href={`/etiket?lot=${encodeURIComponent(sonLot)}`} className="btn btn--ikincil">
            {sonLot} için etiket yazdır
          </Link>
        </div>
      )}
      <div className="izgara-form">
        {!parcaId && (
          <div className="alan">
            <label htmlFor={`${onek}parcaId`}>Parça</label>
            <select className="girdi" required={!formsuz} {...alan("parcaId")}>
              <option value="">Parça seçin</option>
              {parcalar.map((p) => (
                <option key={p.id} value={p.id}>{p.kod} – {p.ad}</option>
              ))}
            </select>
          </div>
        )}
        {!tedarikci && (
          <div className="alan">
            <label htmlFor={`${onek}tedarikci`}>Tedarikçi</label>
            <SecimVeyaYeni id={`${onek}tedarikci`} required={!formsuz} secenekler={tedarikciListesi?.map((t) => t.ad) ?? []}
              value={form.tedarikci} onChange={(v) => setForm({ ...form, tedarikci: v })}
              bosEtiketi="Tedarikçi seçin" yeniEtiketi="Yeni tedarikçi…" />
          </div>
        )}
        <div className="alan">
          <label htmlFor={`${onek}lotNo`}>Lot No</label>
          <input className="girdi girdi--mono" required={!formsuz} maxLength={50} {...alan("lotNo")} />
          <NumaraUyarisi tur="lot" deger={form.lotNo} />
        </div>
        <div className="alan">
          <label htmlFor={`${onek}adet`}>Adet</label>
          <SayiGirdi id={`${onek}adet`} min={1} required={!formsuz} value={form.adet} onChange={(v) => setForm({ ...form, adet: v })} />
        </div>
        <div className="alan">
          <label htmlFor={`${onek}siparisTarihi`}>Sipariş Tarihi</label>
          <input type="date" className="girdi" required={!formsuz} {...alan("siparisTarihi")} />
        </div>
        <div className="alan">
          <label htmlFor={`${onek}siparisNo`}>Sipariş / İrsaliye No</label>
          <input className="girdi" maxLength={100} {...alan("siparisNo")} />
        </div>
      </div>
      <div className="dugme-grup">
        {formsuz ? (
          <button type="button" className="btn btn--kucuk" disabled={bekliyor} onClick={() => kaydet()}>{bekliyor ? "Kaydediliyor…" : "Stoğa Ekle"}</button>
        ) : (
          <button type="submit" className="btn" disabled={bekliyor}>{bekliyor ? "Kaydediliyor…" : "Stoğa Ekle"}</button>
        )}
        {kapat && <button type="button" className="btn btn--ikincil btn--kucuk" onClick={kapat}>Kapat</button>}
      </div>
    </>
  );

  return (
    <section className="acilir-form">
      <h3>{baslik}</h3>
      {formsuz ? (
        <div className="form-dikey" onKeyDown={(e) => { if (e.key === "Enter" && (e.target as HTMLElement).tagName === "INPUT") { e.preventDefault(); kaydet(); } }}>
          {icerik}
        </div>
      ) : (
        <form className="form-dikey" onSubmit={kaydet}>{icerik}</form>
      )}
    </section>
  );
}
