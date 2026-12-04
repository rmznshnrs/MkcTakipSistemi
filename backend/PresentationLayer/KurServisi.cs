using System.Globalization;
using System.Xml.Linq;
using Microsoft.Extensions.Caching.Memory;

namespace PresentationLayer;

public class KurServisi(HttpClient http, IMemoryCache onbellek, ILogger<KurServisi> log) : IKurServisi
{
    public const string Adres = "https://www.tcmb.gov.tr/kurlar/today.xml";
    private const string Anahtar = "tcmb-kurlar";
    private static readonly string[] Birimler = ["USD", "EUR", "GBP"];

    public async Task<KurlarDto> GuncelAsync(CancellationToken ct = default)
    {
        if (onbellek.TryGetValue(Anahtar, out KurlarDto? kayitli) && kayitli is not null) return kayitli;
        try
        {
            var kurlar = Coz(await http.GetStringAsync(Adres, ct));
            onbellek.Set(Anahtar, kurlar, TimeSpan.FromHours(1));
            return kurlar;
        }
        catch (Exception hata) when (hata is HttpRequestException or TaskCanceledException or FormatException or System.Xml.XmlException)
        {
            if (ct.IsCancellationRequested) throw;
            log.LogWarning(hata, "Merkez Bankası kurları alınamadı");
            throw new IsKuraliHatasi("Merkez Bankası kurları şu an alınamadı. Kuru elle girin.");
        }
    }

    public static KurlarDto Coz(string xml)
    {
        var kok = XDocument.Parse(xml).Root ?? throw new FormatException("Kur belgesi boş.");
        var tarih = DateOnly.ParseExact((string?)kok.Attribute("Tarih") ?? "", "dd.MM.yyyy", CultureInfo.InvariantCulture);
        var kurlar = new Dictionary<string, decimal>();
        foreach (var d in kok.Elements("Currency"))
        {
            var kod = (string?)d.Attribute("CurrencyCode");
            if (kod is null || !Birimler.Contains(kod)) continue;
            if (!decimal.TryParse((string?)d.Element("ForexSelling"), NumberStyles.Number, CultureInfo.InvariantCulture, out var satis) || satis <= 0) continue;
            var birim = int.TryParse((string?)d.Element("Unit"), out var u) && u > 0 ? u : 1;
            kurlar[kod] = Math.Round(satis / birim, 4);
        }
        if (kurlar.Count == 0) throw new FormatException("Kur bulunamadı.");
        return new KurlarDto(tarih, kurlar);
    }
}
