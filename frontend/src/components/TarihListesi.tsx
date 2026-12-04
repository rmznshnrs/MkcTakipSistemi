"use client";

export function tarihleriBoyutla(tarihler: string[], adet: number, varsayilan = "") {
  const n = Math.max(0, Math.floor(adet) || 0);
  return Array.from({ length: n }, (_, i) => tarihler[i] ?? tarihler[tarihler.length - 1] ?? varsayilan);
}

export default function TarihListesi({ on, tarihler, setTarihler }: {
  on: string;
  tarihler: string[];
  setTarihler: (t: string[]) => void;
}) {
  if (!tarihler.length) return null;
  const degistir = (i: number, d: string) => setTarihler(tarihler.map((x, j) => (j === i ? d : x)));
  return (
    <div className="tarih-listesi">
      <div className="bas-satir">
        <span className="alan-baslik">Planlanan tarihler · her ürün için ayrı (boş bırakılırsa bugün)</span>
        {tarihler.length > 1 && (
          <button type="button" className="btn-baglanti" onClick={() => setTarihler(tarihler.map(() => tarihler[0]))}>
            İlk tarihi hepsine uygula
          </button>
        )}
      </div>
      <div className="tarih-izgara">
        {tarihler.map((t, i) => (
          <div key={i} className="alan">
            <label htmlFor={`${on}-${i}`}>{i + 1}. ürün</label>
            <input id={`${on}-${i}`} type="date" className="girdi girdi--kucuk" value={t} onChange={(e) => degistir(i, e.target.value)} />
          </div>
        ))}
      </div>
    </div>
  );
}
