using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DataAccessLayer.Migrations
{
    /// <inheritdoc />
    public partial class HurdaGeriAlmaIrsaliye : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "IrsaliyeNo",
                table: "Satis");

            migrationBuilder.CreateTable(
                name: "HurdaGeriAlma",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    UretimId = table.Column<int>(type: "int", nullable: false),
                    Tur = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    HurdaAciklama = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                    HurdaKullaniciId = table.Column<int>(type: "int", nullable: false),
                    HurdaZamani = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false),
                    Aciklama = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                    OlusturanKullaniciId = table.Column<int>(type: "int", nullable: false),
                    OlusturmaZamani = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_HurdaGeriAlma", x => x.Id);
                    table.CheckConstraint("CK_HurdaGeriAlma_Aciklama", "LEN([Aciklama]) > 0");
                    table.ForeignKey(
                        name: "FK_HurdaGeriAlma_Kullanici_HurdaKullaniciId",
                        column: x => x.HurdaKullaniciId,
                        principalTable: "Kullanici",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_HurdaGeriAlma_Kullanici_OlusturanKullaniciId",
                        column: x => x.OlusturanKullaniciId,
                        principalTable: "Kullanici",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_HurdaGeriAlma_Uretim_UretimId",
                        column: x => x.UretimId,
                        principalTable: "Uretim",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_HurdaGeriAlma_HurdaKullaniciId",
                table: "HurdaGeriAlma",
                column: "HurdaKullaniciId");

            migrationBuilder.CreateIndex(
                name: "IX_HurdaGeriAlma_OlusturanKullaniciId",
                table: "HurdaGeriAlma",
                column: "OlusturanKullaniciId");

            migrationBuilder.CreateIndex(
                name: "IX_HurdaGeriAlma_UretimId",
                table: "HurdaGeriAlma",
                column: "UretimId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "HurdaGeriAlma");

            migrationBuilder.AddColumn<string>(
                name: "IrsaliyeNo",
                table: "Satis",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: false,
                defaultValue: "");
        }
    }
}
