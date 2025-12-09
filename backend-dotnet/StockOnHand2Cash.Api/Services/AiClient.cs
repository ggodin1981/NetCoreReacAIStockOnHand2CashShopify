using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Extensions.Configuration;

namespace StockOnHand2Cash.Api.Services;

public class AiClient
{
    private readonly HttpClient _http;
    private readonly string _apiKey;
    private readonly string _model;
    private readonly string _baseUrl;

    public AiClient(HttpClient http, IConfiguration config)
    {
        _http = http;
        _apiKey = config["Ai:ApiKey"] ?? "";
        _model = config["Ai:Model"] ?? "gpt-4.1-mini";
        _baseUrl = config["Ai:BaseUrl"] ?? "https://api.openai.com/v1/chat/completions";
    }

    public async Task<string> ChatAsync(List<Dictionary<string, string>> messages)
    {
        if (string.IsNullOrWhiteSpace(_apiKey))
            return "AI API key is not configured. Please set Ai:ApiKey in appsettings.json.";

        var payload = new
        {
            model = _model,
            messages = messages
        };

        using var req = new HttpRequestMessage(HttpMethod.Post, _baseUrl);
        req.Headers.Authorization = new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", _apiKey);
        req.Content = JsonContent.Create(payload);

        var res = await _http.SendAsync(req);
        res.EnsureSuccessStatusCode();

        var json = await res.Content.ReadAsStringAsync();
        using var doc = JsonDocument.Parse(json);
        var root = doc.RootElement;

        var content = root.GetProperty("choices")[0]
            .GetProperty("message")
            .GetProperty("content")
            .GetString();

        return content ?? string.Empty;
    }
}
