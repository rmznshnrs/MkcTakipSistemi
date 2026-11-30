# MKC Takip Sistemi

Elektronik ürün üreten bir firma için stok, üretim, müşteri talebi ve sevkiyat takibi; lot ve
seri numarası bazında izlenebilirlik.

## Çalıştırma

```
docker compose up --build
```

ya da (.NET 10, SQL Server Express, Node.js):

```
dotnet run --project backend/PresentationLayer
cd frontend && npm install && npm run dev
```

Adres: http://localhost:3000 — kullanıcı `admin`, şifre ayrıca iletilir. Örnek veriler ilk açılışta yüklenir.

## Temel kurallar

- Her mal girişine sistem bir stok giriş numarası verir (`SG-0001`); tedarikçinin paketteki lot
  numarası ayrıca tutulur ve aramada bulunur.
- Stok düşümü FIFO: sipariş tarihi en eski giriş önce kullanılır; gerekirse birden çok girişten düşülür.
- Her üretilen ürün kendi seri numarasını alır (`U1-0001`); seri no öneki ürün kodundan oluşur.
- Stok yetmezse üretim kaydedilmez, eksik parçalar ve adetleri gösterilir.
- Müşteri talebi (`SP-0001`) stoktaki üründen ayrılarak ya da üretilerek karşılanır; eksikler üretim
  sırasına talep tarihine göre girer. Hazır olan ürünler sevkiyata düşer, kargoya verilene kadar
  gönderilmiş sayılmaz.
- Hatalı işaretlenen stok girişi istenirse üretime kapatılır. Ürünler kendiliğinden geri çağrılmaz;
  geri çağrılacaklar seçilir. Hatalı stoktan yapılmış ürün satışta uyarı verir ve ancak onayla satılır.
- Geri çağrılan ürün müşteriden iade alınır, sorun yoksa müşteriye geri verilir ya da hurdaya ayrılır.
- Parça ve ürünler kullanımdan kaldırılabilir; hiç kullanılmamışsa silinebilir.
- Bir seri numarası yalnız bir kez satılır. Üretim ve satış kayıtları silinmez.
- Kullanıcı yönetimi, hatalı işaretleme, geri çağırma ve stok düzeltme yalnız yönetici rolündedir.
