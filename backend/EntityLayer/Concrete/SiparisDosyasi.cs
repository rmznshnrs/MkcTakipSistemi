namespace EntityLayer.Concrete;

public class SiparisDosyasi
{
    public int Id { get; set; }
    public int SiparisId { get; set; }
    public Siparis? Siparis { get; set; }
    public required string Ad { get; set; }
    public string IcerikTuru { get; set; } = "application/octet-stream";
    public long Boyut { get; set; }
    public byte[] Icerik { get; set; } = [];
    public DateTimeOffset YuklemeZamani { get; set; }
    public int YukleyenKullaniciId { get; set; }
    public Kullanici? YukleyenKullanici { get; set; }
}
