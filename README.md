# MKC Takip Sistemi

Elektronik ürün üreten bir firma için stok, üretim, müşteri talebi ve sevkiyat takibi; lot ve
seri numarası bazında izlenebilirlik.

Site örnek verilerle açılır. Kullanıcı adı `admin`; şifre size ayrıca iletilir.

## Docker ile açma

1. Docker Desktop'ı açın.
2. Proje klasöründe terminalde çalıştırın:

   ```
   docker compose up --build
   ```

3. Tarayıcıda http://localhost:3000 adresini açın.

İlk açılış 5–10 dakika sürebilir. Kapatmak için terminalde **Ctrl + C**.

## Docker'sız açma

.NET SDK 10, SQL Server Express ve Node.js kurulu olmalıdır.

1. Sunucuyu başlatın:

   ```
   dotnet run --project backend/PresentationLayer
   ```

2. Ayrı bir terminalde arayüzü başlatın:

   ```
   cd frontend
   npm install
   npm run dev
   ```

3. Tarayıcıda http://localhost:3000 adresini açın.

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
