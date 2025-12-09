namespace StockOnHand2Cash.Api.Models;

public class AiQuery
{
    public int Id { get; set; }
    public string Type { get; set; } = "stock_analyst";
    public string Question { get; set; } = string.Empty;
    public string? Answer { get; set; }
    public string? MetaJson { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
