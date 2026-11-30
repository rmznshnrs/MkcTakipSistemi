"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import Mesaj, { type MesajBilgisi } from "@/components/Mesaj";
import KullanimIslemleri from "@/components/KullanimIslemleri";
import { parcalar, urunler, type UrunListe } from "@/lib/api";
import { useGecikmeli, useVeri } from "@/lib/kancalar";
import UrunBilgisi from "./UrunBilgisi";
import UrunFormu from "./UrunFormu";

export default function UrunlerEkrani() {
  const router = useRouter();
  const params = useSearchParams();
  const yeni = params.get("yeni") === "1";
  const seciliId = Number(params.get("urun")) || null;
  const duzenle = params.get("duzenle") === "1";

  const [arama, setArama] = useState("");
  const aranan = useGecikmeli(arama.trim());
  const { veri: liste, hata, yenile } = useVeri(() => urunler.listele(aranan), [aranan]);
  const { veri: tumParcalar } = useVeri(() => parcalar.secim(), []);
  const [basari, setBasari] = useState<{ id: number; mesaj: MesajBilgisi } | null>(null);
  const { veri: detay, hata: detayHatasi, yenile: detayYenile } = useVeri(
    () => (seciliId ? urunler.getir(seciliId) : Promise.resolve(null)),
    [seciliId],
  );

  useEffect(() => {
    if (yeni || seciliId || !liste || aranan) return;
    const ilk = liste.find((u) => u.aktif) ?? liste[0];
    router.replace(ilk ? `/urunler?urun=${ilk.id}` : "/urunler?yeni=1");
  }, [yeni, seciliId, liste, aranan, router]);

  function listeOgesi(u: UrunListe) {
    const secili = !yeni && u.id === seciliId;
    return (
      <Link
        key={u.id}
        href={`/urunler?urun=${u.id}`}
        className={`liste-oge${secili ? " liste-oge--secili" : ""}${u.aktif ? "" : " liste-oge--pasif"}`}
        aria-current={secili ? "page" : undefined}
      >
        <span className="liste-oge-ad">{u.ad}</span>
        <span className="liste-oge-alt">
          Kod: <span className="mono">{u.kod}</span>
        </span>
      </Link>
    );
  }

  function kaydedildi(id: number, metin: string) {
    setBasari({ id, mesaj: { tur: "success", metin } });
    yenile();
    if (id === seciliId) detayYenile();
    router.replace(`/urunler?urun=${id}`);
  }

  return (
    <main className="icerik">
      <section className="kart kart--liste">
        <div className="bas-satir bas-satir--liste">
          <h2>Ürünler</h2>
          <Link href="/urunler?yeni=1" className="btn btn--kucuk">+ Yeni ürün</Link>
        </div>
        <input
          type="search"
          className="girdi girdi--liste-ara"
          aria-label="Ürün ara"
          placeholder="Ürün kodu ya da adı"
          value={arama}
          onChange={(e) => setArama(e.target.value)}
        />
        {hata && <div className="mesaj mesaj--error">{hata}</div>}
        {liste?.filter((u) => u.aktif).map(listeOgesi)}
        {!!liste?.some((u) => !u.aktif) && (
          <>
            <div className="liste-ara-baslik">Kullanımdan Kaldırılanlar</div>
            {liste.filter((u) => !u.aktif).map(listeOgesi)}
          </>
        )}
        {liste?.length === 0 && (
          <p className="not">{aranan ? "Sonuç yok." : "Ürün yok."}</p>
        )}
      </section>

      <section className="kart kart--genis kart--bosluklu">
        {detayHatasi && !yeni && <div className="mesaj mesaj--error">{detayHatasi}</div>}
        {!yeni && basari?.id === seciliId && <Mesaj mesaj={basari.mesaj} />}
        {yeni ? (
          <UrunFormu key="yeni" urun={null} parcalar={tumParcalar ?? []} kaydedildi={kaydedildi} />
        ) : detay && detay.id === seciliId ? (
          duzenle ? (
            <UrunFormu key={JSON.stringify(detay)} urun={detay} parcalar={tumParcalar ?? []} kaydedildi={kaydedildi} />
          ) : (
            <>
              <UrunBilgisi urun={detay} uretimSayisi={liste?.find((u) => u.id === seciliId)?.uretimSayisi} />
              {(() => {
                const u = liste?.find((x) => x.id === seciliId);
                return u && (
                  <KullanimIslemleri ad={u.kod} aktif={u.aktif} silinebilir={u.silinebilir}
                    aktiflik={(a) => urunler.aktiflik(u.id, a)} sil={() => urunler.sil(u.id)}
                    degisti={(m) => {
                      yenile();
                      if (u.silinebilir && m.endsWith("silindi.")) router.replace("/urunler");
                      else { setBasari({ id: u.id, mesaj: { tur: "success", metin: m } }); detayYenile(); }
                    }} />
                );
              })()}
            </>
          )
        ) : (
          !detayHatasi && <p className="yukleniyor">Yükleniyor…</p>
        )}
      </section>
    </main>
  );
}
