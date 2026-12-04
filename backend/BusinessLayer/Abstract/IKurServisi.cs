namespace BusinessLayer.Abstract;

public interface IKurServisi
{
    Task<KurlarDto> GuncelAsync(CancellationToken ct = default);
}
