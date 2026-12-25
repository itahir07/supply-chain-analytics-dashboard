# 📦 Supply Chain Analytics Dashboard

> Interactive Power BI dashboard analyzing supply chain performance across executive KPIs, supplier reliability, inventory & demand forecasting, and sales & logistics.

## 🎯 Project Objectives

### Part 1 — Executive View
- Track headline KPIs including **OTIF %**, **on-time delivery**, **inventory value**, and **late orders**
- Compare **monthly OTIF** against the 95% target
- Monitor **inventory value by warehouse**

### Part 2 — Supplier Performance
- Rank suppliers by **OTIF**, **lead time**, and **fill rate**
- Identify suppliers below reliability thresholds
- Analyze **freight cost** and purchase-order volume

### Part 3 — Inventory & Forecasting
- Track **inventory value**, **stockout rate**, and **turnover**
- Compare **demand forecast** against actual demand
- Measure **forecast MAPE** and accuracy

### Part 4 — Sales & Logistics
- Monitor **order fill rate**, **late orders**, and **freight cost per unit**
- Analyze shipping delays by warehouse
- Review sales-order fulfillment over time

## 🛠️ Tools & Technologies

| Tool | Purpose |
|------|--------|
| **Power BI Desktop** | Dashboard design, interactive visualizations |
| **DAX** | Calculated measures & KPIs |
| **Power Query (M)** | Data cleaning & transformation |
| **SQL** | Data extraction from source database |

## 📁 Project Structure

```
├── reports/
│   ├── Supply_Chain_project.pbix              # Main Power BI dashboard file
│   ├── Supply_Chain_project.pbip              # Power BI Project file
│   ├── Supply_Chain_project.Report/           # Report definition
│   └── Supply_Chain_project.SemanticModel/    # Semantic model
├── data/
│   ├── dim_product.csv
│   ├── dim_supplier.csv
│   ├── dim_warehouse.csv
│   ├── fact_inventory_monthly.csv
│   ├── fact_purchase_orders.csv
│   ├── fact_sales_orders.csv
│   └── README.md                              # Data source documentation
├── sql/
│   └── supply_chain_queries.sql               # KPI validation queries
├── docs/
│   └── Supply_Chain_Project_Guide.docx        # Project guide
├── assets/                                    # Dashboard screenshots
├── .gitignore
├── LICENSE
└── README.md
```

## 📊 Data Sources

| Dataset | Description |
|---------|-------------|
| dim_product.csv | Product catalog with category, unit cost, and unit price |
| dim_supplier.csv | Supplier master with country and reliability rating |
| dim_warehouse.csv | Warehouse locations and regions |
| fact_inventory_monthly.csv | Monthly inventory snapshots, demand forecast, and actual demand |
| fact_purchase_orders.csv | Purchase orders with quantities, dates, and freight cost |
| fact_sales_orders.csv | Sales orders with shipped quantities, delays, and delivery dates |

## 📥 View the Dashboard

The `.pbix` file is fully built and included in this repo — download it directly:

[**Download Supply_Chain_project.pbix →**](https://github.com/itahir07/supply-chain-analytics-dashboard/raw/main/reports/Supply_Chain_project.pbix)

The Power BI Project (`.pbip`) files are also included in `reports/`.

Open with [Power BI Desktop](https://powerbi.microsoft.com/desktop/) (free) to explore all visuals and filters.

## 🖼️ Dashboard Previews

### Executive View
![Executive View](assets/executive-overview.png)

### Supplier Performance
![Supplier Performance](assets/supplier-performance.png)

### Inventory & Forecasting
![Inventory & Forecasting](assets/inventory-forecasting.png)

### Sales & Logistics
![Sales & Logistics](assets/sales-logistics.png)

## 🚀 Getting Started

1. Download `reports/Supply_Chain_project.pbix`
2. Open with [Power BI Desktop](https://powerbi.microsoft.com/desktop/)
3. Refresh data connections if prompted
4. Use filters and slicers to explore all 4 pages

## 📝 License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.
