# Multi-stage build: frontend + backend
FROM node:20-alpine AS frontend-build
WORKDIR /src/frontend
COPY ./frontend/package*.json ./
RUN npm install
COPY ./frontend .
RUN npm run build

FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src
COPY ./backend-dotnet/StockOnHand2Cash.Api ./backend-dotnet/StockOnHand2Cash.Api
RUN dotnet restore ./backend-dotnet/StockOnHand2Cash.Api/StockOnHand2Cash.Api.csproj
RUN dotnet publish ./backend-dotnet/StockOnHand2Cash.Api/StockOnHand2Cash.Api.csproj -c Release -o /app/publish

FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS final
WORKDIR /app
COPY --from=build /app/publish .
COPY --from=frontend-build /src/frontend/dist ./wwwroot
ENV ASPNETCORE_URLS=http://+:8080
EXPOSE 8080
ENTRYPOINT ["dotnet", "StockOnHand2Cash.Api.dll"]
