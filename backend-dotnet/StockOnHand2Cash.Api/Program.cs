using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using StockOnHand2Cash.Api.Data;
using StockOnHand2Cash.Api.Services;

var builder = WebApplication.CreateBuilder(args);

// DbContext
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection")));

// Shopify & AI services
builder.Services.AddHttpClient<ShopifyClient>();
builder.Services.AddScoped<ShopifySyncService>();

builder.Services.AddHttpClient<AiClient>();
builder.Services.AddScoped<AiStockAnalystService>();

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// JWT Auth
var jwtSection = builder.Configuration.GetSection("Jwt");
var key = jwtSection["Key"] ?? throw new InvalidOperationException("Jwt:Key missing");
var issuer = jwtSection["Issuer"];
var audience = jwtSection["Audience"];

var signingKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(key));

builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
}).AddJwtBearer(options =>
{
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = !string.IsNullOrWhiteSpace(issuer),
        ValidIssuer = issuer,
        ValidateAudience = !string.IsNullOrWhiteSpace(audience),
        ValidAudience = audience,
        ValidateIssuerSigningKey = true,
        IssuerSigningKey = signingKey,
        ValidateLifetime = true,
        ClockSkew = TimeSpan.FromMinutes(2)
    };
});

builder.Services.AddAuthorization(options =>
{
    options.AddPolicy("AdminOnly", policy =>
    {
        policy.RequireAuthenticatedUser();
        policy.RequireRole("admin");
    });
});

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        policy.AllowAnyOrigin()
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

var app = builder.Build();

app.UseCors("AllowFrontend");

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseHttpsRedirection();
app.UseAuthentication();
app.UseAuthorization();

// Static files
app.UseDefaultFiles();
app.UseStaticFiles();

// DTOs
public record LoginRequest(string Username, string Password);
public record LoginResponse(string Token, DateTime ExpiresAt);
public record StockQuestionDto(string Question);

// Auth endpoints (no auth required)
app.MapPost("/api/auth/login", (LoginRequest req, IConfiguration config) =>
{
    var adminUser = config.GetSection("AdminUser");
    var username = adminUser["Username"] ?? "admin";
    var password = adminUser["Password"] ?? "ChangeMe123!";

    if (!string.Equals(req.Username, username, StringComparison.OrdinalIgnoreCase) ||
        req.Password != password)
    {
        return Results.Unauthorized();
    }

    var jwtSection = config.GetSection("Jwt");
    var key = jwtSection["Key"] ?? throw new InvalidOperationException("Jwt:Key missing");
    var issuer = jwtSection["Issuer"];
    var audience = jwtSection["Audience"];
    var expiresMinutes = int.TryParse(jwtSection["ExpiresMinutes"], out var m) ? m : 120;

    var signingKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(key));
    var creds = new SigningCredentials(signingKey, SecurityAlgorithms.HmacSha256);

    var claims = new[]
    {
        new Claim(JwtRegisteredClaimNames.Sub, req.Username),
        new Claim(ClaimTypes.Name, req.Username),
        new Claim(ClaimTypes.Role, "admin")
    };

    var token = new JwtSecurityToken(
        issuer: issuer,
        audience: audience,
        claims: claims,
        expires: DateTime.UtcNow.AddMinutes(expiresMinutes),
        signingCredentials: creds);

    var tokenString = new JwtSecurityTokenHandler().WriteToken(token);

    return Results.Ok(new LoginResponse(tokenString, DateTime.UtcNow.AddMinutes(expiresMinutes)));
});

// Protected dashboard endpoint
app.MapGet("/api/shopify/dashboard", async (AppDbContext db) =>
{
    var totalProducts = await db.Products.CountAsync();
    var totalOrders = await db.Orders.CountAsync();
    var totalRevenue = await db.Orders.SumAsync(o => (decimal?)o.TotalPrice) ?? 0m;

    var today = DateOnly.FromDateTime(DateTime.UtcNow);

    var todaySalesTotal = await db.Orders
        .Where(o => o.OrderedAt.HasValue && DateOnly.FromDateTime(o.OrderedAt.Value) == today)
        .SumAsync(o => (decimal?)o.TotalPrice) ?? 0m;

    var todayOrdersCount = await db.Orders
        .Where(o => o.OrderedAt.HasValue && DateOnly.FromDateTime(o.OrderedAt.Value) == today)
        .CountAsync();

    var bestSellers = await db.OrderItems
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
        .Take(5)
        .ToListAsync();

    const int lowStockThreshold = 10;
    var lowStockAlerts = await db.Products
        .Where(p => p.TotalInventory < lowStockThreshold)
        .OrderBy(p => p.TotalInventory)
        .Select(p => new
        {
            p.Id,
            p.Title,
            total_inventory = p.TotalInventory,
            p.Status
        })
        .Take(10)
        .ToListAsync();

    var now = DateOnly.FromDateTime(DateTime.UtcNow);
    var nearExpiryLimit = now.AddDays(30);

    var nearExpiryAlerts = await db.Products
        .Where(p => p.ExpiryDate != null &&
                    DateOnly.FromDateTime(p.ExpiryDate.Value) >= now &&
                    DateOnly.FromDateTime(p.ExpiryDate.Value) <= nearExpiryLimit)
        .OrderBy(p => p.ExpiryDate)
        .Select(p => new
        {
            p.Id,
            p.Title,
            p.ExpiryDate,
            total_inventory = p.TotalInventory
        })
        .Take(10)
        .ToListAsync();

    var onSaleItems = await db.Products
        .Where(p => p.IsOnSale)
        .OrderByDescending(p => p.DiscountPercent)
        .Select(p => new
        {
            p.Id,
            p.Title,
            p.DiscountPercent,
            total_inventory = p.TotalInventory
        })
        .Take(10)
        .ToListAsync();

    var recentTransactions = await db.Orders
        .OrderByDescending(o => o.OrderedAt)
        .Select(o => new
        {
            o.Id,
            o.Name,
            o.FinancialStatus,
            o.FulfillmentStatus,
            o.TotalPrice,
            o.Currency,
            o.OrderedAt
        })
        .Take(10)
        .ToListAsync();

    return Results.Ok(new
    {
        total_products = totalProducts,
        total_orders = totalOrders,
        total_revenue = totalRevenue,
        today_sales_total = todaySalesTotal,
        today_orders_count = todayOrdersCount,
        best_sellers = bestSellers,
        low_stock_alerts = lowStockAlerts,
        near_expiry_alerts = nearExpiryAlerts,
        on_sale_items = onSaleItems,
        recent_transactions = recentTransactions,
        author = "Software Developer: Gregorio Godin Jr"
    });
}).RequireAuthorization("AdminOnly");

// Protected sync endpoints
app.MapPost("/api/shopify/sync/products", async (ShopifySyncService sync) =>
{
    var count = await sync.SyncProductsAsync();
    return Results.Ok(new { synced_products = count });
}).RequireAuthorization("AdminOnly");

app.MapPost("/api/shopify/sync/orders", async (ShopifySyncService sync) =>
{
    var count = await sync.SyncOrdersAsync();
    return Results.Ok(new { synced_orders = count });
}).RequireAuthorization("AdminOnly");

// Protected AI endpoints
app.MapPost("/api/ai/stock-analyst", async (AiStockAnalystService ai, StockQuestionDto dto) =>
{
    if (string.IsNullOrWhiteSpace(dto.Question))
        return Results.BadRequest(new { error = "Question is required." });

    var answer = await ai.AnalyseAsync(dto.Question);
    return Results.Ok(new { question = dto.Question, answer });
}).RequireAuthorization("AdminOnly");

app.MapGet("/api/ai/stock-analyst/daily-summary", async (AiStockAnalystService ai) =>
{
    var summary = await ai.DailySummaryAsync();
    return Results.Ok(new { summary });
}).RequireAuthorization("AdminOnly");

// Fallback to SPA
app.MapFallbackToFile("index.html");

app.Run();
