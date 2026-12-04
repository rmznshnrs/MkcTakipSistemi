using System.Net;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Logging.Abstractions;

namespace Tests;

public class KurTestleri
{
    private const string Ornek = """
        <?xml version="1.0" encoding="UTF-8"?>
        <Tarih_Date Tarih="04.12.2026" Date="12/04/2026" Bulten_No="2026/229">
          <Currency Kod="USD" CurrencyCode="USD"><Unit>1</Unit><ForexBuying>50.8084</ForexBuying><ForexSelling>50.8999</ForexSelling></Currency>
          <Currency Kod="EUR" CurrencyCode="EUR"><Unit>1</Unit><ForexBuying>59.1</ForexBuying><ForexSelling>59.2061</ForexSelling></Currency>
          <Currency Kod="JPY" CurrencyCode="JPY"><Unit>100</Unit><ForexSelling>33.1</ForexSelling></Currency>
          <Currency Kod="GBP" CurrencyCode="GBP"><Unit>1</Unit><ForexSelling></ForexSelling></Currency>
        </Tarih_Date>
        """;

    [Fact]
    public void Merkez_bankasi_belgesinden_doviz_satis_kurlari_okunur()
    {
        var k = KurServisi.Coz(Ornek);
        Assert.Equal(new DateOnly(2026, 12, 4), k.Tarih);
        Assert.Equal(new Dictionary<string, decimal> { ["USD"] = 50.8999m, ["EUR"] = 59.2061m }, k.Kurlar);
    }

    [Fact]
    public async Task Kurlar_onbellekten_gelir_ve_hata_anlasilir_doner()
    {
        var sayac = new SahteSunucu(Ornek);
        var servis = new KurServisi(new HttpClient(sayac), new MemoryCache(new MemoryCacheOptions()), NullLogger<KurServisi>.Instance);
        Assert.Equal(50.8999m, (await servis.GuncelAsync()).Kurlar["USD"]);
        await servis.GuncelAsync();
        Assert.Equal(1, sayac.Istek);

        var bozuk = new KurServisi(new HttpClient(new SahteSunucu(null)), new MemoryCache(new MemoryCacheOptions()), NullLogger<KurServisi>.Instance);
        var hata = await Assert.ThrowsAsync<IsKuraliHatasi>(() => bozuk.GuncelAsync());
        Assert.Contains("elle", hata.Message);
    }

    private sealed class SahteSunucu(string? icerik) : HttpMessageHandler
    {
        public int Istek { get; private set; }

        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage istek, CancellationToken ct)
        {
            Istek++;
            return Task.FromResult(icerik is null
                ? new HttpResponseMessage(HttpStatusCode.ServiceUnavailable)
                : new HttpResponseMessage(HttpStatusCode.OK) { Content = new StringContent(icerik) });
        }
    }
}
