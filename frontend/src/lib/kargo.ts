export const KARGO_FIRMALARI: { ad: string; adres: (no: string) => string }[] = [
  { ad: "Yurtiçi Kargo", adres: (no) => `https://www.yurticikargo.com/tr/online-servisler/gonderi-sorgula?code=${no}` },
  { ad: "Aras Kargo", adres: (no) => `https://kargotakip.araskargo.com.tr/mainpage.aspx?code=${no}` },
  { ad: "PTT Kargo", adres: (no) => `https://gonderitakip.ptt.gov.tr/Track/Verify?q=${no}` },
  { ad: "Sürat Kargo", adres: (no) => `https://www.suratkargo.com.tr/KargoTakip/?kargotakipno=${no}` },
  { ad: "DHL", adres: (no) => `https://www.dhl.com/tr-tr/home/tracking.html?tracking-id=${no}` },
];

export function takipAdresi(firma: string, takipNo: string) {
  const f = KARGO_FIRMALARI.find((k) => k.ad.toLocaleLowerCase("tr") === firma.trim().toLocaleLowerCase("tr"));
  return f && takipNo.trim() ? f.adres(encodeURIComponent(takipNo.trim())) : null;
}
