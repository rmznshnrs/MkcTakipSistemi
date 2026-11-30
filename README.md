# MKC Takip Sistemi

Elektronik ürün üreten bir firma için stok, üretim, müşteri talebi ve sevkiyat takibi; lot ve
seri numarası bazında izlenebilirlik.

- **Parçadan bütüne:** bir stok girişindeki parça ne zaman, nereden alındı; hangi ürünlerde (seri no)
  kullanıldı; o ürünler kime gönderildi?
- **Bütünden parçaya:** bir seri numaralı ürünün içinde hangi parçalar, hangi stok girişlerinden, kaçar adet var?

## Yapı

| Klasör | İçerik |
|---|---|
| `backend/` | .NET 10 Web API (katmanlar: EntityLayer, DataAccessLayer, BusinessLayer, SharedLayer, PresentationLayer, Tests) |
| `frontend/` | Next.js web arayüzü |

Veritabanı SQL Server; şema EF Core migration'larıyla kurulur.

Siteyi açmanın iki yolu var: **Docker ile** (yalnız Docker Desktop yeterli) ya da **Docker'sız**
(.NET, SQL Server ve Node.js kurulur). İkisinde de site örnek verilerle açılır.

## Docker ile çalıştırma

1. Docker Desktop'ı kurun ve açın.
2. Proje klasöründe bir terminal açıp şunu çalıştırın:

   ```
   docker compose up --build
   ```

3. Terminalde `Ready` ve `Application started` yazıları görününce tarayıcıyı kendiniz açıp
   http://localhost:3000 adresine gidin (tarayıcı kendiliğinden açılmaz).
4. Kullanıcı adı `admin`; şifre size ayrıca iletilir.

İlk açılış internet hızına göre 5–10 dakika sürebilir (gerekenler indirilir, örnek veriler yüklenir);
sonraki açılışlar kısa sürer.

Durdurmak için terminalde **Ctrl + C**, ardından Docker Desktop'ı kapatın. Veriler Docker içinde
saklanır, bir sonraki açılışta aynen durur. Örnek verilere sıfırdan dönmek için `docker compose down -v`.

## Docker'sız çalıştırma

Gerekenler:

- .NET SDK 10 (sürüm `global.json`'da)
- SQL Server Express
- Node.js LTS

Ayar dosyası hazırlamaya gerek yoktur.

1. Sunucuyu başlatın (ilk açılışta veritabanı kendiliğinden kurulur ve örnek veriler yüklenir):

   ```
   dotnet run --project backend/PresentationLayer
   ```

2. Ayrı bir terminalde web arayüzünü başlatın:

   ```
   cd frontend
   npm install
   npm run dev
   ```

3. Tarayıcıda http://localhost:3000 adresini açın. Kullanıcı adı `admin`; şifre size ayrıca iletilir.

Varsayılan veritabanı `localhost\SQLEXPRESS` üzerinde `StokLotSistemi` adıyla oluşturulur.
Farklı bir sunucu ya da kendi ayarlarınız için `backend/PresentationLayer/appsettings.Development.example.json`
dosyasını `appsettings.Development.json` olarak kopyalayıp düzenleyin (bu dosya repoya girmez).

## Testler

```
dotnet test StokLotSistemi.sln
```

Testler gerçek SQL Server'da ayrı bir veritabanında (`LotTakip_Test`) çalışır; her çalıştırmada
yeniden kurulur. Başka bir ad için `LOTTAKIP_TEST_DB` ortam değişkeni kullanılır.

Web arayüzü için: `npm run lint` ve `npm run build` (`frontend` klasöründe).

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
- Kendi kaydolan kullanıcı yönetici onaylayınca giriş yapabilir.
- Kullanıcı yönetimi, hatalı işaretleme, geri çağırma ve stok düzeltme yalnız yönetici rolündedir.
