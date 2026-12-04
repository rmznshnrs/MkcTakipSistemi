namespace EntityLayer.Concrete;

public class Urun
{
    public int Id { get; set; }
    public required string Kod { get; set; }
    public required string Ad { get; set; }
    public required string SeriOneki { get; set; }
    public string MusteriUrunKodu { get; set; } = "";
    public decimal? SatisFiyati { get; set; }
    public decimal? KdvOrani { get; set; }
    public string ParaBirimi { get; set; } = "TRY";
    public decimal? Kur { get; set; }
    public string Aciklama { get; set; } = "";
    public bool Aktif { get; set; } = true;

    public List<UrunAgaci> Agac { get; set; } = [];
    public List<Uretim> Uretimler { get; set; } = [];
}
