using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using StockOnHand2Cash.Api.Data;

namespace StockOnHand2Cash.Api.Services;

public class AiStockAnalystService
{
    private readonly AppDbContext _db;
    private readonly AiClient _client;

    public AiStockAnalystService(AppDbContext db, AiClient client)
    {
        _db = db;
        _client = client;
    }

    public async Task<string> AnalyseAsync(string question)
    {
        var totalProducts = await _db.Products.CountAsync();
        var totalOrders = await _db.Orders.CountAsync();
        var totalRevenue = await _db.Orders.SumAsync(o => (decimal?)o.TotalPrice) ?? 0m;

        var bestSellers = await _db.OrderItems
            .Where(oi => oi.ProductId != null)
            .GroupBy(oi => new { oi.ProductId, oi.Product!.Title })
            .Select(g => new
            {
                product_id = g.Key.ProductId!,
                title = g.Key.Title,
                total_quantity_sold = g.Sum(x => x.Quantity),
                total_revenue = g.Sum(x => x.TotalPrice)
            })
            .OrderByDescending(x => x.total_quantity_sold)
            .Take(10)
            .ToListAsync();

        var contextObj = new
        {
            total_products = totalProducts,
            total_orders = totalOrders,
            total_revenue = totalRevenue,
            best_sellers = bestSellers
        };

        var contextJson = JsonSerializer.Serialize(contextObj);

        var messages = new List<Dictionary<string, string>>
        {
            new()
            {
                ["role"] = "system",
                ["content"] = "You are a senior commerce back-office analyst for an e-commerce cosmetics brand."
            },
            new()
            {
                ["role"] = "user",
                ["content"] = $"Context: {contextJson}\n\nQuestion: {question}"
            }
        };

        var answer = await _client.ChatAsync(messages);
        return answer;
    }

    public Task<string> DailySummaryAsync()
    {
        var q = "Provide a concise daily commerce back-office summary. Keep it under 10 bullet points.";
        return AnalyseAsync(q);
    }
}
