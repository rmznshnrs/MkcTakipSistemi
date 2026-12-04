"use client";

import { useId, useRef, useState } from "react";
import { icerir } from "@/lib/bicim";

export interface Secenek { deger: string; etiket: string; alt?: string }

export default function AramaliSecim({ id, secenekler, value, onChange, required, placeholder = "Yazarak arayın", ariaLabel }: {
  id?: string;
  secenekler: Secenek[];
  value: string;
  onChange: (deger: string) => void;
  required?: boolean;
  placeholder?: string;
  ariaLabel?: string;
}) {
  const listeId = useId();
  const secili = secenekler.find((s) => s.deger === value);
  const [metin, setMetin] = useState<string | null>(null);
  const [isaret, setIsaret] = useState(0);
  const kutu = useRef<HTMLDivElement>(null);
  const acik = metin !== null;
  const aranan = (metin ?? "").trim();
  const gorunen = secenekler.filter((s) => icerir(`${s.etiket} ${s.alt ?? ""}`, aranan)).slice(0, 50);

  function sec(s: Secenek) {
    onChange(s.deger);
    setMetin(null);
  }

  return (
    <div
      className="aramali-secim"
      ref={kutu}
      onBlur={(e) => { if (!kutu.current?.contains(e.relatedTarget as Node)) setMetin(null); }}
    >
      <input
        id={id}
        className="girdi"
        role="combobox"
        aria-expanded={acik}
        aria-controls={listeId}
        aria-label={ariaLabel}
        autoComplete="off"
        required={required && !secili}
        placeholder={secili ? undefined : placeholder}
        value={acik ? metin : secili ? `${secili.etiket}${secili.alt ? ` – ${secili.alt}` : ""}` : ""}
        onFocus={(e) => { setMetin(""); setIsaret(0); e.target.select(); }}
        onChange={(e) => { setMetin(e.target.value); setIsaret(0); }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") { e.preventDefault(); setMetin(metin ?? ""); setIsaret((i) => Math.min(i + 1, gorunen.length - 1)); }
          else if (e.key === "ArrowUp") { e.preventDefault(); setIsaret((i) => Math.max(i - 1, 0)); }
          else if (e.key === "Enter" && acik && gorunen[isaret]) { e.preventDefault(); sec(gorunen[isaret]); }
          else if (e.key === "Escape") setMetin(null);
        }}
      />
      {acik && (
        <ul id={listeId} role="listbox" className="aramali-secim-liste">
          {gorunen.map((s, i) => (
            <li key={s.deger} role="option" aria-selected={s.deger === value}>
              <button
                type="button"
                tabIndex={-1}
                className={`aramali-secim-oge${i === isaret ? " aramali-secim-oge--isaretli" : ""}`}
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => setIsaret(i)}
                onClick={() => sec(s)}
              >
                <span className="mono">{s.etiket}</span>
                {s.alt && <span className="soluk"> {s.alt}</span>}
              </button>
            </li>
          ))}
          {gorunen.length === 0 && <li className="not aramali-secim-bos">Sonuç yok.</li>}
        </ul>
      )}
    </div>
  );
}
