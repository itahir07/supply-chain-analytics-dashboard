# Data Sources

The Supply Chain Analytics Dashboard uses the following data sources:

| File | Description |
|------|-------------|
| dim_product.csv | Product catalog with category, unit cost, and unit price |
| dim_supplier.csv | Supplier master with country and reliability rating |
| dim_warehouse.csv | Warehouse locations and regions |
| fact_inventory_monthly.csv | Monthly inventory snapshots with closing stock, demand forecast, and actual demand |
| fact_purchase_orders.csv | Purchase orders with supplier, quantities, promised and received dates, and freight cost |
| fact_sales_orders.csv | Sales orders with quantities shipped, ship delay, and promised vs delivered dates |

> **Note**: These 6 star-schema CSV files are included in this folder and feed the Power BI semantic model.
