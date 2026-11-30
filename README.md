# Stok Lot Sistemi

Elektronik ürün üreten bir firma için stok, üretim ve satış takibi; lot ve seri numarası
bazında izlenebilirlik.

- **Parçadan bütüne:** bir lottaki parça ne zaman, nereden alındı; hangi ürünlerde (seri no)
  kullanıldı; o ürünler kime satıldı?
- **Bütünden parçaya:** bir seri numaralı ürünün içinde hangi parçalar, hangi lotlardan, kaçar adet var?

## Yapı

| Klasör | İçerik |
|---|---|
| `backend/` | .NET 10 Web API (katmanlar: EntityLayer, DataAccessLayer, BusinessLayer, SharedLayer, PresentationLayer, Tests) |
| `frontend/` | Next.js web arayüzü |

Veritabanı SQL Server; şema EF Core migration'larıyla kurulur.

## Gerekenler

- .NET SDK 10 (sürüm `global.json`'da)
- SQL Server (Express yeterli)
- Node.js LTS

## Kurulum ve çalıştırma

Ayar dosyası hazırlamaya gerek yoktur. Bilgisayarda SQL Server Express kurulu olması yeterlidir.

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

## Docker ile çalıştırma

.NET, SQL Server ve Node.js kurmadan, yalnız Docker Desktop ile çalıştırmak için proje klasöründe:

```
docker compose up --build
```

İlk açılış birkaç dakika sürer (veritabanı, sunucu ve arayüz hazırlanır, örnek veriler yüklenir).
Ardından http://localhost:3000 adresini açın. Kullanıcı adı `admin`; şifre size ayrıca iletilir.

Durdurmak için `docker compose down`. Veriler Docker içinde saklanır; sıfırdan başlamak için
`docker compose down -v`.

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
- Aynı anda üretilen ürünler ortak bir ürün lot numarası (`U1-L001`), her ürün kendi seri
  numarasını (`U1-0001`) alır. Seri no öneki ürün kodundan oluşur.
- Stok yetmezse üretim kaydedilmez, eksik parçalar ve adetleri gösterilir.
- Hatalı işaretlenen stok girişi istenirse üretime kapatılır. Ürünler kendiliğinden geri çağrılmaz;
  geri çağrılacaklar seçilir. Hatalı lotlu ürün satışta uyarı verir ve ancak onayla satılır.
- Geri çağrılan ürün müşteriden iade alınır ya da sorun yoksa müşteriye geri verilir.
- Bir seri numarası yalnız bir kez satılır. Üretim ve satış kayıtları silinmez.
- Kendi kaydolan kullanıcı yönetici onaylayınca giriş yapabilir. Şifremi unuttum bağlantısı
  e-postayla gider (`Posta` ayarları); SMTP ayarlı değilse e-posta API klasöründe `posta/` altına yazılır.
- Kullanıcı yönetimi, hatalı işaretleme, geri çağırma ve stok düzeltme yalnız yönetici rolündedir.
