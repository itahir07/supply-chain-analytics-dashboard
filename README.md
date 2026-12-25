# Supply Chain Analytics Dashboard

<p align="center">
  <a href="https://itahir07.github.io/supply-chain-analytics-dashboard/">
    <img src="https://img.shields.io/badge/Open%20Live%20Interactive%20Dashboard-2FE7E4?style=for-the-badge&logo=googlechrome&logoColor=245D6A" alt="Open Live Interactive Dashboard" />
  </a>
</p>

<p align="center">
  <strong><a href="https://itahir07.github.io/supply-chain-analytics-dashboard/">Open Live Interactive Dashboard</a></strong>
  · works in the browser with no install, login, or backend
</p>

This repository contains Tahir’s complete supply chain analytics project: star-schema CSVs, SQL validation queries, a Power BI Desktop model (`.pbix` / `.pbip`), and a GitHub Pages dashboard that recalculates the same 17 KPIs from the source files.

## Dashboard preview

| Executive Overview | Supplier Performance |
| --- | --- |
| ![Executive Overview](docs/screenshots/executive-overview.png) | ![Supplier Performance](docs/screenshots/supplier-performance.png) |

| Inventory & Forecasting | Sales & Logistics |
| --- | --- |
| ![Inventory and Forecasting](docs/screenshots/inventory-forecasting.png) | ![Sales and Logistics](docs/screenshots/sales-logistics.png) |

## Executive summary

The dataset is a synthetic 2026 distribution network with **8 suppliers**, **25 products**, **4 warehouses** (Mumbai, Delhi, Chennai, Kolkata), **3,000 purchase orders**, **6,000 sales orders**, and **1,200 monthly inventory snapshots**.

Unfiltered results computed from the CSVs using the DAX definitions in `powerbi/Supply_Chain_project.SemanticModel/model.bim`:

| KPI | Value |
| --- | ---: |
| Total POs | 3,000 |
| OTIF % | 78.6% |
| On-Time Delivery % | 85.4% |
| Average Lead Time | 10.1 days |
| PO Fill Rate % | 98.6% |
| Total Freight Cost | ₹10,06,620.48 |
| Freight Cost per Unit | ₹1.24 |
| Order Fill Rate % | 97.7% |
| Late Orders | 710 |
| Inventory Value | ₹7,70,53,046.51 |
| Stockout Rate % | 0.2% |
| Forecast MAPE % | 16.0% |
| Forecast Accuracy % | 83.99% |
| COGS | ₹1,72,27,681.62 |
| Inventory Turnover | 2.68 |
| OTIF vs Target | −16.37 pp vs 95% |

**What the numbers say**

- OTIF is **78.6%**, **16.4 percentage points below** the 95% target. On-time delivery is healthier at **85.4%**, so in-full misses are a material part of the OTIF gap. PO fill rate is **98.6%**.
- Supplier OTIF ranges from **93.6% (Supplier A, India)** to **63.7% (Supplier G, China)**. Suppliers **G (63.7%)**, **H (69.3%)**, and **C (72.4%)** sit below the 75% table threshold.
- Customer order fill rate is **97.7%**, but **710** sales orders were delivered after the promised date.
- Forecast error is about **16.0% MAPE** (accuracy **84.0%**). Stockouts are rare (**2 of 1,200** product-warehouse months), so the inventory risk in this extract is forecast error and excess stock rather than widespread shortage.
- Monthly OTIF dipped to **71.7% in June 2026** and recovered to **82.9% in August**.

## The 17 KPIs

All measures follow `model.bim`. Percent measures use `DIVIDE`. Inventory value and COGS use product `unit_cost`.

| Measure | DAX logic |
| --- | --- |
| Total POs | `COUNTROWS(fact_purchase_orders)` |
| OTIF % | On-time **and** in-full POs ÷ Total POs |
| On-Time Delivery % | On-time POs ÷ delivered POs |
| Average Lead Time | Average days from `order_date` to `received_date` |
| PO Fill Rate % | `SUM(qty_received) / SUM(qty_ordered)` |
| Total Freight Cost | `SUM(freight_cost)` |
| Freight Cost per Unit | Total freight ÷ qty received |
| Order Fill Rate % | `SUM(qty_shipped) / SUM(qty_ordered)` on sales orders |
| Late Orders | Sales orders with `delivered_date > promised_date` |
| Inventory Value | `SUMX(closing_stock × unit_cost)` across filtered months |
| Stockout Rate % | Rows with `closing_stock = 0` ÷ inventory rows |
| Forecast MAPE % | Average of `|actual − forecast| / actual` where actual ≠ 0 |
| Forecast Accuracy % | `1 − Forecast MAPE %` |
| COGS | `SUMX(qty_shipped × unit_cost)` |
| Inventory Turnover | COGS ÷ average monthly inventory value |
| OTIF vs Target | `OTIF % − 0.95` |
| Total Delivered POs | Count of POs with a received date (supporting measure) |

The live dashboard uses these same definitions. Global filters for **Category**, **Warehouse**, **Supplier**, and **month range** recalculate every card and chart. Supplier filters apply to purchase-order facts only, because sales and inventory tables have no supplier key in the star schema.

## Data model

```
dim_supplier 1──* fact_purchase_orders *──1 dim_product
dim_warehouse 1──* fact_purchase_orders
dim_product   1──* fact_sales_orders    *──1 dim_warehouse
dim_product   1──* fact_inventory_monthly *──1 dim_warehouse
```

| File | Rows | Grain |
| --- | ---: | --- |
| `data/dim_supplier.csv` | 8 | Supplier |
| `data/dim_product.csv` | 25 | Product |
| `data/dim_warehouse.csv` | 4 | Warehouse |
| `data/fact_purchase_orders.csv` | 3,000 | Purchase order |
| `data/fact_sales_orders.csv` | 6,000 | Sales order |
| `data/fact_inventory_monthly.csv` | 1,200 | Product × warehouse × month-end |

## Folder structure

```
.
├── index.html                          # GitHub Pages dashboard
├── css/dashboard.css
├── js/dashboard.js
├── vendor/chart.umd.min.js
├── data/                               # Star-schema CSVs
├── sql/supply_chain_queries.sql        # KPI validation queries
├── docs/
│   ├── Supply_Chain_Project_Guide.docx
│   └── screenshots/
├── powerbi/
│   ├── Supply_Chain_project.pbix
│   ├── Supply_Chain_project.pbip
│   ├── Supply_Chain_project.Report/
│   └── Supply_Chain_project.SemanticModel/
└── .github/workflows/pages.yml
```

## Open the Power BI files locally

1. Install [Power BI Desktop](https://www.microsoft.com/download/details.aspx?id=58494).
2. Clone this repository.
3. Open `powerbi/Supply_Chain_project.pbip` (preferred) or `powerbi/Supply_Chain_project.pbix`.
4. The semantic model currently points at the original CSV paths used when the project was authored:
   `C:\Users\tohir\OneDrive\Desktop\TAHIR_CV\Supply_Chain_Project\`.
   If refresh fails, open **Transform data → Data source settings** and point each query at this repo’s `data/` folder.
5. Keep `Supply_Chain_project.Report` and `Supply_Chain_project.SemanticModel` next to the `.pbip` file.

SQL Server versions of the KPI checks live in `sql/supply_chain_queries.sql`. The project narrative is in `docs/Supply_Chain_Project_Guide.docx`.

## Run the web dashboard locally

GitHub Pages serves the repo root. Any static file server works:

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080/`. The dashboard loads `./data/*.csv` with relative paths, so it also works from the project Pages URL:

https://itahir07.github.io/supply-chain-analytics-dashboard/

## Deploy

`.github/workflows/pages.yml` publishes the static site from `main` to GitHub Pages. The workflow enables Pages automatically on the first successful deploy. If a deploy still fails with “Get Pages site failed”, open **Settings → Pages** and set **Source** to **GitHub Actions**, then re-run the workflow.
