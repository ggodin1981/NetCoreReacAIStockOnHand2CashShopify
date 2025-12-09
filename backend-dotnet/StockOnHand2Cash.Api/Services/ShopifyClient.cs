using System.Net.Http.Json;
using Microsoft.Extensions.Configuration;

namespace StockOnHand2Cash.Api.Services;

public class ShopifyClient
{
    private readonly HttpClient _http;

    public ShopifyClient(HttpClient http, IConfiguration config)
    {
        _http = http;

        var domain = config["Shopify:Domain"] ?? throw new InvalidOperationException("Shopify:Domain missing");
        var token = config["Shopify:AccessToken"] ?? throw new InvalidOperationException("Shopify:AccessToken missing");
        var version = config["Shopify:ApiVersion"] ?? "2025-01";

        _http.BaseAddress = new Uri($"https://{domain}/admin/api/{version}/");
        _http.DefaultRequestHeaders.Clear();
        _http.DefaultRequestHeaders.Add("X-Shopify-Access-Token", token);
        _http.DefaultRequestHeaders.Add("Accept", "application/json");
    }

    public async Task<List<ShopifyProduct>> GetProductsAsync(int limit = 100)
    {
        var response = await _http.GetFromJsonAsync<ShopifyProductsResponse>($"products.json?limit={limit}");
        return response?.Products ?? new List<ShopifyProduct>();
    }

    public async Task<List<ShopifyOrder>> GetOrdersAsync(int limit = 100, string status = "any")
    {
        var response = await _http.GetFromJsonAsync<ShopifyOrdersResponse>($"orders.json?limit={limit}&status={status}");
        return response?.Orders ?? new List<ShopifyOrder>();
    }
}
