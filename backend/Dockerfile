FROM mcr.microsoft.com/dotnet/sdk:10.0 AS derle
WORKDIR /kaynak
COPY backend/ backend/
RUN dotnet publish backend/PresentationLayer/PresentationLayer.csproj -c Release -o /cikti

FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /uygulama
COPY --from=derle /cikti .
ENV ASPNETCORE_URLS=http://+:8080
EXPOSE 8080
ENTRYPOINT ["dotnet", "PresentationLayer.dll"]
