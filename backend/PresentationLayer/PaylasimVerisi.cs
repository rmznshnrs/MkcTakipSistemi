using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Storage;

namespace PresentationLayer;

public static class PaylasimVerisi
{
    private const string Kaynak = "PresentationLayer.Veri.paylasim-verisi.sql";

    public static void VarsayilanAyarlar(ConfigurationManager ayarlar)
    {
        if (string.IsNullOrWhiteSpace(ayarlar.GetConnectionString("LotTakip")))
            ayarlar["ConnectionStrings:LotTakip"] =
                @"Server=localhost\SQLEXPRESS;Database=StokLotSistemi;Trusted_Connection=True;TrustServerCertificate=True";
        if (string.IsNullOrWhiteSpace(ayarlar["Jwt:Anahtar"]))
            ayarlar["Jwt:Anahtar"] = Convert.ToBase64String(System.Security.Cryptography.RandomNumberGenerator.GetBytes(48));
    }

    public static async Task IlkAcilistaKurAsync(IServiceProvider servisler, bool ornekVeri = true)
    {
        using var kapsam = servisler.CreateScope();
        var db = kapsam.ServiceProvider.GetRequiredService<AppDbContext>();
        if (await db.GetService<IRelationalDatabaseCreator>().ExistsAsync())
        {
            try
            {
                if (await db.Kullanicilar.AnyAsync())
                    return;
            }
            catch (Microsoft.Data.SqlClient.SqlException)
            {
            }
        }

        await db.Database.MigrateAsync();
        await using var akis = typeof(PaylasimVerisi).Assembly.GetManifestResourceStream(Kaynak);
        if (akis is null)
            return;
        using var okuyucu = new StreamReader(akis);
        var betik = await okuyucu.ReadToEndAsync();
        await using var islem = await db.Database.BeginTransactionAsync();
        var baglanti = db.Database.GetDbConnection();
        var parcalar = betik.Replace("\r\n", "\n").Split("\n;;\n", StringSplitOptions.RemoveEmptyEntries)
            .Where(p => !string.IsNullOrWhiteSpace(p)).ToList();
        if (!ornekVeri)
            parcalar = [parcalar[0], "DELETE FROM [Kullanici] WHERE [KullaniciAdi] <> N'admin';"];
        foreach (var parca in parcalar)
        {
            await using var komut = baglanti.CreateCommand();
            komut.Transaction = islem.GetDbTransaction();
            komut.CommandText = parca;
            await komut.ExecuteNonQueryAsync();
        }
        await islem.CommitAsync();
        Console.WriteLine(ornekVeri ? "Veritabanı kuruldu ve örnek veriler yüklendi." : "Veritabanı boş olarak kuruldu.");
    }
}
