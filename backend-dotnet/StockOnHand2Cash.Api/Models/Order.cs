namespace StockOnHand2Cash.Api.Models;

public class Order
{
    public int Id { get; set; }
    public long ShopifyId { get; set; }
    public string? Name { get; set; }
    public string? FinancialStatus { get; set; }
    public string? FulfillmentStatus { get; set; }
    public decimal TotalPrice { get; set; }
    public string Currency { get; set; } = "AUD";
    public DateTime? OrderedAt { get; set; }

    public List<OrderItem> Items { get; set; } = new();
}
