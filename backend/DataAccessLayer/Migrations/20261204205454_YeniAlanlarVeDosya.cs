using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DataAccessLayer.Migrations
{
    /// <inheritdoc />
    public partial class YeniAlanlarVeDosya : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterColumn<string>(
                name: "SeriOneki",
                table: "Urun",
                type: "nvarchar(60)",
                maxLength: 60,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(20)",
                oldMaxLength: 20);

            migrationBuilder.AddColumn<decimal>(
                name: "KdvOrani",
                table: "Urun",
                type: "decimal(5,2)",
                precision: 5,
                scale: 2,
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "Kur",
                table: "Urun",
                type: "decimal(18,4)",
                precision: 18,
                scale: 4,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "MusteriUrunKodu",
                table: "Urun",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "ParaBirimi",
                table: "Urun",
                type: "nvarchar(3)",
                maxLength: 3,
                nullable: false,
                defaultValue: "TRY");

            migrationBuilder.AddColumn<decimal>(
                name: "SatisFiyati",
                table: "Urun",
                type: "decimal(18,4)",
                precision: 18,
                scale: 4,
                nullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "SeriNo",
                table: "Uretim",
                type: "nvarchar(80)",
                maxLength: 80,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(50)",
                oldMaxLength: 50);

            migrationBuilder.AddColumn<decimal>(
                name: "BirimMaliyet",
                table: "StokLotu",
                type: "decimal(18,4)",
                precision: 18,
                scale: 4,
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "Kur",
                table: "StokLotu",
                type: "decimal(18,4)",
                precision: 18,
                scale: 4,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ParaBirimi",
                table: "StokLotu",
                type: "nvarchar(3)",
                maxLength: 3,
                nullable: false,
                defaultValue: "TRY");

            migrationBuilder.AddColumn<string>(
                name: "IrsaliyeNo",
                table: "Satis",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "Kutu",
                table: "Parca",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "VergiDairesi",
                table: "Musteri",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "VergiNo",
                table: "Musteri",
                type: "nvarchar(20)",
                maxLength: 20,
                nullable: false,
                defaultValue: "");

            migrationBuilder.CreateTable(
                name: "SiparisDosyasi",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    SiparisId = table.Column<int>(type: "int", nullable: false),
                    Ad = table.Column<string>(type: "nvarchar(255)", maxLength: 255, nullable: false),
                    IcerikTuru = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Boyut = table.Column<long>(type: "bigint", nullable: false),
                    Icerik = table.Column<byte[]>(type: "varbinary(max)", nullable: false),
                    YuklemeZamani = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false),
                    YukleyenKullaniciId = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SiparisDosyasi", x => x.Id);
                    table.ForeignKey(
                        name: "FK_SiparisDosyasi_Kullanici_YukleyenKullaniciId",
                        column: x => x.YukleyenKullaniciId,
                        principalTable: "Kullanici",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_SiparisDosyasi_Siparis_SiparisId",
                        column: x => x.SiparisId,
                        principalTable: "Siparis",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_SiparisDosyasi_SiparisId",
                table: "SiparisDosyasi",
                column: "SiparisId");

            migrationBuilder.CreateIndex(
                name: "IX_SiparisDosyasi_YukleyenKullaniciId",
                table: "SiparisDosyasi",
                column: "YukleyenKullaniciId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "SiparisDosyasi");

            migrationBuilder.DropColumn(
                name: "KdvOrani",
                table: "Urun");

            migrationBuilder.DropColumn(
                name: "Kur",
                table: "Urun");

            migrationBuilder.DropColumn(
                name: "MusteriUrunKodu",
                table: "Urun");

            migrationBuilder.DropColumn(
                name: "ParaBirimi",
                table: "Urun");

            migrationBuilder.DropColumn(
                name: "SatisFiyati",
                table: "Urun");

            migrationBuilder.DropColumn(
                name: "BirimMaliyet",
                table: "StokLotu");

            migrationBuilder.DropColumn(
                name: "Kur",
                table: "StokLotu");

            migrationBuilder.DropColumn(
                name: "ParaBirimi",
                table: "StokLotu");

            migrationBuilder.DropColumn(
                name: "IrsaliyeNo",
                table: "Satis");

            migrationBuilder.DropColumn(
                name: "Kutu",
                table: "Parca");

            migrationBuilder.DropColumn(
                name: "VergiDairesi",
                table: "Musteri");

            migrationBuilder.DropColumn(
                name: "VergiNo",
                table: "Musteri");

            migrationBuilder.AlterColumn<string>(
                name: "SeriOneki",
                table: "Urun",
                type: "nvarchar(20)",
                maxLength: 20,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(60)",
                oldMaxLength: 60);

            migrationBuilder.AlterColumn<string>(
                name: "SeriNo",
                table: "Uretim",
                type: "nvarchar(50)",
                maxLength: 50,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(80)",
                oldMaxLength: 80);
        }
    }
}
