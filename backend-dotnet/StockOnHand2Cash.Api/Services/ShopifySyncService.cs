using Microsoft.EntityFrameworkCore;
using StockOnHand2Cash.Api.Data;
using StockOnHand2Cash.Api.Models;

namespace StockOnHand2Cash.Api.Services;

public class ShopifySyncService
{
    private readonly ShopifyClient _client;
    private readonly AppDbContext _db;

    public ShopifySyncService(ShopifyClient client, AppDbContext db)
    {
        _client = client;
        _db = db;
    }

    public async Task<int> SyncProductsAsync()
    {
        var shopifyProducts = await _client.GetProductsAsync(250);

        foreach (var sp in shopifyProducts)
        {
            var product = await _db.Products.FirstOrDefaultAsync(p => p.ShopifyId == sp.Id);

            var totalInventory = sp.Variants.FirstOrDefault()?.InventoryQuantity ?? 0;

            if (product is null)
            {
                product = new Product
                {
                    ShopifyId = sp.Id,
                    Title = sp.Title,
                    BodyHtml = sp.BodyHtml,
                    Handle = sp.Handle,
                    Status = sp.Status ?? "active",
                    TotalInventory = totalInventory,
                    Image = sp.Image?.Src
                };
                _db.Products.Add(product);
            }
            else
            {
                product.Title = sp.Title;
                product.BodyHtml = sp.BodyHtml;
                product.Handle = sp.Handle;
                product.Status = sp.Status ?? "active";
                product.TotalInventory = totalInventory;
                product.Image = sp.Image?.Src;
            }
        }

        return await _db.SaveChangesAsync();
    }

    public async Task<int> SyncOrdersAsync()
    {
        var shopifyOrders = await _client.GetOrdersAsync(100, "any");

        foreach (var so in shopifyOrders)
        {
            var order = await _db.Orders
                .Include(o => o.Items)
                .FirstOrDefaultAsync(o => o.ShopifyId == so.Id);

            var totalPrice = decimal.TryParse(so.TotalPrice ?? "0", out var tp) ? tp : 0m;
            var currency = so.Currency ?? "AUD";

            if (order is null)
            {
                order = new Order
                {
                    ShopifyId = so.Id,
                    Name = so.Name,
                    FinancialStatus = so.FinancialStatus,
                    FulfillmentStatus = so.FulfillmentStatus,
                    TotalPrice = totalPrice,
                    Currency = currency,
                    OrderedAt = so.CreatedAt?.ToUniversalTime()
                };
                _db.Orders.Add(order);
            }
            else
            {
                order.Name = so.Name;
                order.FinancialStatus = so.FinancialStatus;
                order.FulfillmentStatus = so.FulfillmentStatus;
                order.TotalPrice = totalPrice;
                order.Currency = currency;
                order.OrderedAt = so.CreatedAt?.ToUniversalTime();

                _db.OrderItems.RemoveRange(order.Items);
                order.Items.Clear();
            }

            foreach (var li in so.LineItems)
            {
                var price = decimal.TryParse(li.Price ?? "0", out var p) ? p : 0m;
                Product? product = null;
                if (li.ProductId.HasValue)
                {
                    product = await _db.Products.FirstOrDefaultAsync(x => x.ShopifyId == li.ProductId.Value);
                }

                var item = new OrderItem
                {
                    Order = order,
                    Product = product,
                    ShopifyLineItemId = li.Id,
                    Quantity = li.Quantity,
                    Price = price,
                    TotalPrice = price * li.Quantity
                };

                order.Items.Add(item);
            }
        }

        return await _db.SaveChangesAsync();
    }
}
