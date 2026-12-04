using Microsoft.EntityFrameworkCore;

namespace Tests;

public class YeniAlanTestleri(TestVeritabani vt) : IsKuraliTesti(vt)
{
    [Fact]
    public async Task Musteri_vergi_bilgileri_kaydedilir_ve_dogrulanir()
    {
        var tanim = new TanimServisi(Db, Stok);
        var m = await tanim.MusteriKaydetAsync(null, new IletisimIstek("Beta Enerji", VergiNo: " 1234567890 ", VergiDairesi: "  Kozyatağı "));
        Assert.Equal(("1234567890", "Kozyatağı"), (m.VergiNo, m.VergiDairesi));
        Assert.Equal("1234567890", (await tanim.MusterilerAsync()).Single(x => x.Id == m.Id).VergiNo);

        await Assert.ThrowsAsync<IsKuraliHatasi>(() => tanim.MusteriKaydetAsync(m.Id, new IletisimIstek("Beta Enerji", VergiNo: "12AB")));
        await Assert.ThrowsAsync<IsKuraliHatasi>(() => tanim.MusteriKaydetAsync(m.Id, new IletisimIstek("Beta Enerji", VergiNo: "123")));
    }

    [Fact]
    public async Task Urun_fiyat_ve_kur_bilgileri()
    {
        var tanim = new TanimServisi(Db, Stok);
        var u = await tanim.UrunGuncelleAsync(Urun.Id, new UrunIstek("IP", "İndikatör Paneli", null, null, "MUS-1", 150.5m, 20, "usd", 34.25m));
        Assert.Equal(("MUS-1", 150.5m, 20m, "USD", 34.25m), (u.MusteriUrunKodu, u.SatisFiyati, u.KdvOrani, u.ParaBirimi, u.Kur));

        var tl = await tanim.UrunGuncelleAsync(Urun.Id, new UrunIstek("IP", "İndikatör Paneli", null, null, "MUS-1", 150.5m, 20, "TRY", 34.25m));
        Assert.Null(tl.Kur);

        await Assert.ThrowsAsync<IsKuraliHatasi>(() => tanim.UrunGuncelleAsync(Urun.Id, new UrunIstek("IP", "İndikatör Paneli", KdvOrani: 120)));
        await Assert.ThrowsAsync<IsKuraliHatasi>(() => tanim.UrunGuncelleAsync(Urun.Id, new UrunIstek("IP", "İndikatör Paneli", ParaBirimi: "JPY")));
        await Assert.ThrowsAsync<IsKuraliHatasi>(() => tanim.UrunGuncelleAsync(Urun.Id, new UrunIstek("IP", "İndikatör Paneli", SatisFiyati: -1)));
    }

    [Fact]
    public async Task Parca_kutu_bilgisi()
    {
        var tanim = new TanimServisi(Db, Stok);
        await tanim.ParcaGuncelleAsync(Led.Id, new ParcaIstek("LED", "LED", 0, null, "  A-3   raf "));
        Assert.Equal("A-3 raf", (await Stok.ParcaStoklariAsync()).Single(p => p.Id == Led.Id).Kutu);
    }

    [Fact]
    public async Task Mal_girisinde_birim_maliyet_ve_kur_tutulur()
    {
        var s = await Stok.MalGirisiAsync(new MalGirisiIstek(Led.Id, "Tedarikçi A", "L-MAL", 5, new(2026, 2, 1), BirimMaliyet: 2.75m, ParaBirimi: "EUR", Kur: 37.1m), Kullanici.Id);
        Assert.Equal((2.75m, "EUR", 37.1m), (s.Lot.BirimMaliyet, s.Lot.ParaBirimi, s.Lot.Kur));

        var bos = await Stok.MalGirisiAsync(new MalGirisiIstek(Led.Id, "Tedarikçi A", "L-MAL-2", 5, new(2026, 2, 1)), Kullanici.Id);
        Assert.Equal((null, "TRY", null), (bos.Lot.BirimMaliyet, bos.Lot.ParaBirimi, bos.Lot.Kur));
    }

    [Fact]
    public async Task Seri_no_urun_kodundan_uc_haneli_ilerler()
    {
        var tanim = new TanimServisi(Db, Stok);
        var yeni = await tanim.UrunOlusturAsync(new UrunIstek("MKC -INPNL0004", "Panel"));
        await tanim.UrunAgaciKaydetAsync(yeni.Id, [new UrunAgaciSatiriIstek(Led.Id, 1)]);
        var s = await Uretim.UretAsync(yeni.Id, 2, Kullanici.Id);
        Assert.Equal(["MKC -INPNL0004-001", "MKC -INPNL0004-002"], s.SeriNolar);
    }

    [Fact]
    public async Task Her_urune_ayri_tarih_verilince_tarih_basina_is_acilir()
    {
        var sira = new UretimSirasiServisi(Db, new StokLotuRepository(Db), new UretimRepository(Db));
        var gecmis = new DateOnly(2025, 12, 1);
        var ilk = await sira.EkleAsync(new UretimEmriIstek(Urun.Id, 3, Tarihler: [gecmis, null, gecmis]), Kullanici.Id);
        Assert.Equal((gecmis, 2), (ilk.PlanlananTarih, ilk.Adet));

        var isler = await sira.ListeAsync();
        Assert.Equal([(gecmis, 2), (Zaman.Bugun(), 1)], isler.Select(e => (e.PlanlananTarih, e.Adet)));

        await Assert.ThrowsAsync<IsKuraliHatasi>(() => sira.EkleAsync(new UretimEmriIstek(Urun.Id, 2, Tarihler: [gecmis]), Kullanici.Id));
    }

    [Fact]
    public async Task Talep_dosyasi_yuklenir_indirilir_ve_silinir()
    {
        var siparis = new SiparisServisi(Db);
        var s = await siparis.OlusturAsync(new SiparisIstek(Musteri.Id, [new SiparisKalemiIstek(Urun.Id, 1)]), Kullanici.Id);

        var y = await siparis.DosyaYukleAsync(s.Id, @"C:\klasor\sipariş.pdf", "application/pdf", [1, 2, 3], Kullanici.Id);
        var d = Assert.Single(y.Dosyalar!);
        Assert.Equal(("sipariş.pdf", 3L, "Depo Görevlisi"), (d.Ad, d.Boyut, d.KullaniciAd));

        var icerik = await siparis.DosyaGetirAsync(s.Id, d.Id);
        Assert.Equal("application/pdf", icerik.IcerikTuru);
        Assert.Equal([1, 2, 3], icerik.Icerik);

        await Assert.ThrowsAsync<IsKuraliHatasi>(() => siparis.DosyaYukleAsync(s.Id, "bos.pdf", "application/pdf", [], Kullanici.Id));
        await Assert.ThrowsAsync<BulunamadiHatasi>(() => siparis.DosyaGetirAsync(s.Id + 1, d.Id));

        Assert.Empty((await siparis.DosyaSilAsync(s.Id, d.Id)).Dosyalar!);
        Assert.False(await Db.SiparisDosyalari.AnyAsync());
    }

    [Fact]
    public async Task Hurda_geri_alinir_ve_kaydi_saklanir()
    {
        await Uretim.UretAsync(Urun.Id, 2, Kullanici.Id);
        await Uretim.HurdayaAyirAsync(new UretimHurdaIstek(["SN-IP-001"], "Kayip", "Bulunamadı"), Admin.Id);
        var id = (await Uretim.UretimGecmisiAsync()).Single(u => u.SeriNo == "SN-IP-001").UretimId;

        var aktif = Assert.Single(await Uretim.HurdalarAsync());
        Assert.Equal(("SN-IP-001", "Kayip", "Bulunamadı", (DateTimeOffset?)null), (aktif.SeriNo, aktif.Tur, aktif.Aciklama, aktif.GeriAlmaZamani));

        await Assert.ThrowsAsync<YetkiHatasi>(() => Uretim.HurdaGeriAlAsync(id, new HurdaGeriAlIstek("x"), Kullanici.Id));
        await Assert.ThrowsAsync<IsKuraliHatasi>(() => Uretim.HurdaGeriAlAsync(id, new HurdaGeriAlIstek(" "), Admin.Id));

        var g = await Uretim.HurdaGeriAlAsync(id, new HurdaGeriAlIstek(" Rafta bulundu "), Admin.Id);
        Assert.Equal(("Bulunamadı", "Rafta bulundu", "Ad Min"), (g.Aciklama, g.GeriAlmaAciklama, g.GeriAlanAd));
        Assert.Null((await Uretim.UretimGecmisiAsync()).Single(u => u.SeriNo == "SN-IP-001").Hurda);
        await Satis.SatilabilirAsync("SN-IP-001");
        await Assert.ThrowsAsync<BulunamadiHatasi>(() => Uretim.HurdaGeriAlAsync(id, new HurdaGeriAlIstek("x"), Admin.Id));

        await Uretim.HurdayaAyirAsync(new UretimHurdaIstek(["SN-IP-001"], "Hurda", "Kırıldı"), Admin.Id);
        var liste = await Uretim.HurdalarAsync("SN-IP-001");
        Assert.Equal([("Hurda", false), ("Kayip", true)], liste.Select(h => (h.Tur, h.GeriAlmaZamani != null)));
    }
}
