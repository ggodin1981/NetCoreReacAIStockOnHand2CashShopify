namespace StockOnHand2Cash.Api.Models;

public class Product
{
    public int Id { get; set; }
    public long ShopifyId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string? BodyHtml { get; set; }
    public string? Handle { get; set; }
    public string Status { get; set; } = "active";
    public int TotalInventory { get; set; }
    public string? Image { get; set; }
    public DateTime? ExpiryDate { get; set; }
    public bool IsOnSale { get; set; }
    public decimal DiscountPercent { get; set; }
}
