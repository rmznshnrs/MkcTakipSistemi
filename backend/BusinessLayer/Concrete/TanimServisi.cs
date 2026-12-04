using Microsoft.EntityFrameworkCore;

namespace BusinessLayer.Concrete;

public class TanimServisi(AppDbContext db, IStokServisi stok) : ITanimServisi
{
    private static string AciklamaTemizle(string? aciklama)
    {
        var a = (aciklama ?? "").Trim();
        if (a.Length > 500)
            throw new IsKuraliHatasi("Açıklama en fazla 500 karakter olabilir.");
        return a;
    }

    public Task<ParcaOzetDto> ParcaOlusturAsync(ParcaIstek istek, CancellationToken ct = default) =>
        ParcaKaydetAsync(null, istek, ct);

    public Task<ParcaOzetDto> ParcaGuncelleAsync(int id, ParcaIstek istek, CancellationToken ct = default) =>
        ParcaKaydetAsync(id, istek, ct);

    private Task<ParcaOzetDto> ParcaKaydetAsync(int? id, ParcaIstek istek, CancellationToken ct)
    {
        var kod = (istek.Kod ?? "").Trim();
        var ad = Donusum.Sadelestir(istek.Ad);
        if (kod.Length == 0 || ad.Length == 0)
            throw new IsKuraliHatasi("Parça kodu ve adı boş olamaz.");
        if (istek.MinStok < 0)
            throw new IsKuraliHatasi("Minimum stok negatif olamaz.");
        var kutu = Donusum.Sadelestir(istek.Kutu);
        if (kutu.Length > 100)
            throw new IsKuraliHatasi("Kutu en fazla 100 karakter olabilir.");
        var aciklama = AciklamaTemizle(istek.Aciklama);

        return Islem.CalistirAsync(db, async () =>
        {
            var parca = id is null
                ? db.Parcalar.Add(new Parca { Kod = kod, Ad = ad }).Entity
                : await db.Parcalar.SingleOrDefaultAsync(p => p.Id == id, ct) ?? throw new BulunamadiHatasi("Parça bulunamadı.");
            if (await db.Parcalar.Where(p => p.Id != parca.Id).AnyAsync(Numara.Ayni<Parca>(p => p.Kod, kod), ct))
                throw new IsKuraliHatasi("Bu kodla bir parça zaten var.");
            (parca.Kod, parca.Ad, parca.MinStok, parca.Aciklama, parca.Kutu) = (kod, ad, istek.MinStok, aciklama, kutu);
            await db.SaveChangesAsync(ct);
            return Donusum.Ozet(parca);
        }, ct);
    }

    public Task ParcaAktifAsync(int id, bool aktif, CancellationToken ct = default) =>
        Islem.CalistirAsync(db, async () =>
        {
            var p = await db.Parcalar.SingleOrDefaultAsync(x => x.Id == id, ct) ?? throw new BulunamadiHatasi("Parça bulunamadı.");
            p.Aktif = aktif;
            await db.SaveChangesAsync(ct);
            return 0;
        }, ct);

    public Task ParcaSilAsync(int id, CancellationToken ct = default) =>
        Islem.CalistirAsync(db, async () =>
        {
            var p = await db.Parcalar.SingleOrDefaultAsync(x => x.Id == id, ct) ?? throw new BulunamadiHatasi("Parça bulunamadı.");
            if (await db.StokLotlari.AnyAsync(l => l.ParcaId == id, ct) || await db.UrunAgaclari.AnyAsync(a => a.ParcaId == id, ct)
                || await db.UretimEmriParcalari.AnyAsync(e => e.ParcaId == id, ct) || await db.TakvimPlanlari.AnyAsync(t => t.ParcaId == id, ct))
                throw new IsKuraliHatasi($"{p.Kod} kullanılmış; silinemez, kullanımdan kaldırabilirsiniz.");
            db.Parcalar.Remove(p);
            await db.SaveChangesAsync(ct);
            return 0;
        }, ct);

    public Task UrunAktifAsync(int id, bool aktif, CancellationToken ct = default) =>
        Islem.CalistirAsync(db, async () =>
        {
            var u = await db.Urunler.SingleOrDefaultAsync(x => x.Id == id, ct) ?? throw new BulunamadiHatasi("Ürün bulunamadı.");
            u.Aktif = aktif;
            await db.SaveChangesAsync(ct);
            return 0;
        }, ct);

    public Task UrunSilAsync(int id, CancellationToken ct = default) =>
        Islem.CalistirAsync(db, async () =>
        {
            var u = await db.Urunler.Include(x => x.Agac).SingleOrDefaultAsync(x => x.Id == id, ct) ?? throw new BulunamadiHatasi("Ürün bulunamadı.");
            if (await db.Uretimler.AnyAsync(x => x.UrunId == id, ct) || await db.SiparisKalemleri.AnyAsync(k => k.UrunId == id, ct)
                || await db.UretimEmirleri.AnyAsync(e => e.UrunId == id, ct))
                throw new IsKuraliHatasi($"{u.Kod} kullanılmış; silinemez, kullanımdan kaldırabilirsiniz.");
            db.UrunAgaclari.RemoveRange(u.Agac);
            db.Urunler.Remove(u);
            await db.SaveChangesAsync(ct);
            return 0;
        }, ct);

    public async Task<List<UrunListeDto>> UrunleriListeleAsync(string? arama = null, CancellationToken ct = default)
    {
        var q = db.Urunler.AsNoTracking();
        arama = arama?.Trim();
        if (!string.IsNullOrEmpty(arama))
            q = q.Where(u => EF.Functions.Like(u.Kod, Arama.Desen(arama)) || EF.Functions.Like(u.Ad, Arama.Desen(arama)));
        return (await q
            .Select(u => new UrunListeDto(u.Id, u.Kod, u.Ad, u.SeriOneki, u.Agac.Count, u.Uretimler.Count, u.Aciklama, u.Aktif,
                !u.Uretimler.Any() && !db.SiparisKalemleri.Any(k => k.UrunId == u.Id) && !db.UretimEmirleri.Any(e => e.UrunId == u.Id), u.MusteriUrunKodu))
            .ToListAsync(ct)).OrderBy(u => u.Kod, DogalSira.Ornek).ToList();
    }

    public async Task<UrunDetayDto?> UrunGetirAsync(int id, CancellationToken ct = default)
    {
        var urun = await db.Urunler.AsNoTracking().Include(u => u.Agac).ThenInclude(a => a.Parca)
            .SingleOrDefaultAsync(u => u.Id == id, ct);
        if (urun is null)
            return null;
        var uretimVar = await db.Uretimler.AnyAsync(u => u.UrunId == id, ct);
        var stoklar = (await stok.ParcaStoklariAsync(ct: ct)).ToDictionary(p => p.Id);
        return new UrunDetayDto(urun.Id, urun.Kod, urun.Ad, urun.SeriOneki, !uretimVar,
            [.. urun.Agac.OrderBy(a => a.Parca!.Kod, DogalSira.Ornek).Select(a => new UrunAgaciSatiriDto(
                a.ParcaId, a.Parca!.Kod, a.Parca.Ad, a.Adet,
                stoklar[a.ParcaId].KullanilabilirStok, stoklar[a.ParcaId].MinAltinda))], urun.Aciklama,
            urun.MusteriUrunKodu, urun.SatisFiyati, urun.KdvOrani, urun.ParaBirimi, urun.Kur);
    }

    public Task<UrunDetayDto> UrunOlusturAsync(UrunIstek istek, CancellationToken ct = default) =>
        UrunKaydetAsync(null, istek, ct);

    public Task<UrunDetayDto> UrunGuncelleAsync(int id, UrunIstek istek, CancellationToken ct = default) =>
        UrunKaydetAsync(id, istek, ct);

    private async Task<UrunDetayDto> UrunKaydetAsync(int? id, UrunIstek istek, CancellationToken ct)
    {
        var kod = (istek.Kod ?? "").Trim();
        var ad = Donusum.Sadelestir(istek.Ad);
        var verilenOnek = (istek.SeriOneki ?? "").Trim();
        if (kod.Length == 0 || ad.Length == 0)
            throw new IsKuraliHatasi("Ürün kodu ve adı boş olamaz.");
        var aciklama = AciklamaTemizle(istek.Aciklama);
        var musteriKodu = Donusum.Sadelestir(istek.MusteriUrunKodu);
        if (musteriKodu.Length > 100)
            throw new IsKuraliHatasi("Müşteri ürün kodu en fazla 100 karakter olabilir.");
        var fiyat = Para.Tutar(istek.SatisFiyati, "Satış fiyatı");
        if (istek.KdvOrani is < 0 or > 100)
            throw new IsKuraliHatasi("KDV oranı 0 ile 100 arasında olmalı.");
        var (paraBirimi, kur) = Para.Kontrol(istek.ParaBirimi, istek.Kur);

        var urunId = await Islem.CalistirAsync(db, async () =>
        {
            var urun = id is null
                ? db.Urunler.Add(new Urun { Kod = kod, Ad = ad, SeriOneki = "" }).Entity
                : await db.Urunler.SingleOrDefaultAsync(u => u.Id == id, ct) ?? throw new BulunamadiHatasi("Ürün bulunamadı.");
            var onek = verilenOnek.Length > 0 ? verilenOnek : id is null ? kod + "-" : urun.SeriOneki;
            if (await db.Urunler.Where(u => u.Id != urun.Id).AnyAsync(Numara.Ayni<Urun>(u => u.Kod, kod), ct))
                throw new IsKuraliHatasi("Bu kodla bir ürün zaten var.");
            if (await db.Urunler.AnyAsync(u => u.SeriOneki == onek && u.Id != urun.Id, ct))
                throw new IsKuraliHatasi(verilenOnek.Length > 0
                    ? "Bu seri no öneki başka bir üründe kullanılıyor."
                    : "Bu ürün kodu daha önce kullanılmış.");
            if (id is not null && !string.Equals(urun.SeriOneki, onek, StringComparison.OrdinalIgnoreCase)
                && await db.Uretimler.AnyAsync(u => u.UrunId == urun.Id, ct))
                throw new IsKuraliHatasi("Üretim yapıldığı için seri no öneki değişemez.");
            (urun.Kod, urun.Ad, urun.SeriOneki, urun.Aciklama) = (kod, ad, onek, aciklama);
            (urun.MusteriUrunKodu, urun.SatisFiyati, urun.KdvOrani, urun.ParaBirimi, urun.Kur) = (musteriKodu, fiyat, istek.KdvOrani, paraBirimi, kur);
            await db.SaveChangesAsync(ct);
            return urun.Id;
        }, ct);
        return (await UrunGetirAsync(urunId, ct))!;
    }

    public async Task<UrunDetayDto> UrunAgaciKaydetAsync(int urunId, IReadOnlyList<UrunAgaciSatiriIstek> satirlar,
                                                         CancellationToken ct = default)
    {
        if (satirlar.Any(s => s.Adet < 1))
            throw new IsKuraliHatasi("Ürün ağacında adet en az 1 olmalı.");
        var tekrar = satirlar.GroupBy(s => s.ParcaId).Where(g => g.Count() > 1).Select(g => g.Key).ToList();

        await Islem.CalistirAsync(db, async () =>
        {
            if (!await db.Urunler.AnyAsync(u => u.Id == urunId, ct))
                throw new BulunamadiHatasi("Ürün bulunamadı.");
            var idler = satirlar.Select(s => s.ParcaId).Distinct().ToList();
            var parcalar = await db.Parcalar.Where(p => idler.Contains(p.Id)).ToDictionaryAsync(p => p.Id, ct);
            if (parcalar.Count != idler.Count)
                throw new BulunamadiHatasi("Ürün ağacındaki parçalardan biri bulunamadı.");
            var eskiParcalar = await db.UrunAgaclari.Where(a => a.UrunId == urunId).Select(a => a.ParcaId).ToListAsync(ct);
            var pasif = parcalar.Values.Where(p => !p.Aktif && !eskiParcalar.Contains(p.Id)).Select(p => p.Kod).ToList();
            if (pasif.Count > 0)
                throw new IsKuraliHatasi($"Kullanımdan kaldırılmış parça ağaca eklenemez: {string.Join(", ", pasif)}");
            if (tekrar.Count > 0)
                throw new IsKuraliHatasi(
                    $"{string.Join(", ", tekrar.Select(i => parcalar[i].Kod))} ağaçta birden fazla kez var; adedini tek satırda girin.");

            var mevcut = await db.UrunAgaclari.Where(a => a.UrunId == urunId).ToListAsync(ct);
            db.UrunAgaclari.RemoveRange(mevcut.Where(a => !idler.Contains(a.ParcaId)));
            foreach (var s in satirlar)
            {
                var satir = mevcut.FirstOrDefault(a => a.ParcaId == s.ParcaId);
                if (satir is null)
                    db.UrunAgaclari.Add(new UrunAgaci { UrunId = urunId, ParcaId = s.ParcaId, Adet = s.Adet });
                else
                    satir.Adet = s.Adet;
            }
            await db.SaveChangesAsync(ct);
            return 0;
        }, ct);
        return (await UrunGetirAsync(urunId, ct))!;
    }

    public Task<List<IletisimDto>> TedarikcilerAsync(CancellationToken ct = default) =>
        db.Tedarikciler.AsNoTracking().OrderBy(t => t.Ad)
            .Select(t => new IletisimDto(t.Id, t.Ad, t.Iletisim, t.Telefon, t.Eposta, t.Adres)).ToListAsync(ct);

    public Task<List<IletisimDto>> MusterilerAsync(CancellationToken ct = default) =>
        db.Musteriler.AsNoTracking().OrderBy(m => m.Ad)
            .Select(m => new IletisimDto(m.Id, m.Ad, m.Iletisim, m.Telefon, m.Eposta, m.Adres, m.VergiNo, m.VergiDairesi)).ToListAsync(ct);

    public Task<IletisimDto> MusteriKaydetAsync(int? id, IletisimIstek istek, CancellationToken ct = default)
    {
        var (ad, telefon, eposta, adres) = IletisimKontrol(istek);
        var vergiNo = (istek.VergiNo ?? "").Trim();
        var vergiDairesi = Donusum.Sadelestir(istek.VergiDairesi);
        if (vergiNo.Length > 0 && (vergiNo.Length is < 10 or > 11 || !vergiNo.All(char.IsAsciiDigit)))
            throw new IsKuraliHatasi("Vergi kimlik no 10 ya da 11 haneli rakam olmalı.");
        if (vergiDairesi.Length > 100)
            throw new IsKuraliHatasi("Vergi dairesi en fazla 100 karakter olabilir.");
        return Islem.CalistirAsync(db, async () =>
        {
            var m = id is null
                ? db.Musteriler.Add(new Musteri { Ad = ad }).Entity
                : await db.Musteriler.SingleOrDefaultAsync(x => x.Id == id, ct) ?? throw new BulunamadiHatasi("Müşteri bulunamadı.");
            if (await db.Musteriler.AnyAsync(x => x.Ad == ad && x.Id != m.Id, ct))
                throw new IsKuraliHatasi("Bu adla bir müşteri zaten var.");
            (m.Ad, m.Telefon, m.Eposta, m.Adres) = (ad, telefon, eposta, adres);
            (m.VergiNo, m.VergiDairesi) = (vergiNo, vergiDairesi);
            await db.SaveChangesAsync(ct);
            return new IletisimDto(m.Id, m.Ad, m.Iletisim, m.Telefon, m.Eposta, m.Adres, m.VergiNo, m.VergiDairesi);
        }, ct);
    }

    public Task<IletisimDto> TedarikciKaydetAsync(int? id, IletisimIstek istek, CancellationToken ct = default)
    {
        var (ad, telefon, eposta, adres) = IletisimKontrol(istek);
        return Islem.CalistirAsync(db, async () =>
        {
            var t = id is null
                ? db.Tedarikciler.Add(new Tedarikci { Ad = ad }).Entity
                : await db.Tedarikciler.SingleOrDefaultAsync(x => x.Id == id, ct) ?? throw new BulunamadiHatasi("Tedarikçi bulunamadı.");
            if (await db.Tedarikciler.AnyAsync(x => x.Ad == ad && x.Id != t.Id, ct))
                throw new IsKuraliHatasi("Bu adla bir tedarikçi zaten var.");
            (t.Ad, t.Telefon, t.Eposta, t.Adres) = (ad, telefon, eposta, adres);
            await db.SaveChangesAsync(ct);
            return new IletisimDto(t.Id, t.Ad, t.Iletisim, t.Telefon, t.Eposta, t.Adres);
        }, ct);
    }

    private static (string Ad, string Telefon, string Eposta, string Adres) IletisimKontrol(IletisimIstek istek)
    {
        var ad = Donusum.Sadelestir(istek.Ad);
        var ayri = istek.Telefon is not null || istek.Eposta is not null || istek.Adres is not null;
        var telefon = Donusum.Sadelestir(istek.Telefon);
        var eposta = (istek.Eposta ?? "").Trim();
        var adres = ((ayri ? istek.Adres : istek.Iletisim) ?? "").Trim();
        if (ad.Length == 0)
            throw new IsKuraliHatasi("Ad boş olamaz.");
        if (ad.Length > 200 || telefon.Length > 50 || eposta.Length > 200 || adres.Length > 500)
            throw new IsKuraliHatasi("Ad 200, telefon 50, e-posta 200, adres 500 karakteri geçemez.");
        if (eposta.Length > 0 && (!System.Net.Mail.MailAddress.TryCreate(eposta, out var e) || e.Address != eposta))
            throw new IsKuraliHatasi("Geçerli bir e-posta girin.");
        return (ad, telefon, eposta, adres);
    }
}
