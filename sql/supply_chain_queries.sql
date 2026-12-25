-- SUPPLY CHAIN PROJECT QUERIES (SQL Server syntax; for PostgreSQL replace DATEDIFF(day,a,b) with (b - a))
-- Load the 6 CSVs into tables with the same names as the files.

-- Q1 Supplier OTIF %
SELECT s.supplier_name,
 COUNT(*) total_pos,
 SUM(CASE WHEN p.received_date<=p.promised_date AND p.qty_received>=p.qty_ordered THEN 1 ELSE 0 END)*100.0/COUNT(*) otif_pct
FROM fact_purchase_orders p JOIN dim_supplier s ON s.supplier_id=p.supplier_id
GROUP BY s.supplier_name ORDER BY otif_pct;

-- Q2 On-time delivery % and average lead time by supplier
SELECT s.supplier_name,
 AVG(CASE WHEN p.received_date<=p.promised_date THEN 1.0 ELSE 0 END)*100 on_time_pct,
 AVG(DATEDIFF(day,p.order_date,p.received_date)) avg_lead_days
FROM fact_purchase_orders p JOIN dim_supplier s ON s.supplier_id=p.supplier_id GROUP BY s.supplier_name;

-- Q3 Purchase fill rate by category
SELECT pr.category, SUM(p.qty_received)*100.0/SUM(p.qty_ordered) fill_rate_pct
FROM fact_purchase_orders p JOIN dim_product pr ON pr.product_id=p.product_id GROUP BY pr.category;

-- Q4 Customer order fill rate and late deliveries by warehouse
SELECT w.warehouse_name, SUM(o.qty_shipped)*100.0/SUM(o.qty_ordered) fill_rate_pct,
 SUM(CASE WHEN o.delivered_date>o.promised_date THEN 1 ELSE 0 END) late_orders
FROM fact_sales_orders o JOIN dim_warehouse w ON w.warehouse_id=o.warehouse_id GROUP BY w.warehouse_name;

-- Q5 Monthly freight cost and cost per unit
SELECT FORMAT(order_date,'yyyy-MM') ym, SUM(freight_cost) freight, SUM(freight_cost)/SUM(qty_received) cost_per_unit
FROM fact_purchase_orders GROUP BY FORMAT(order_date,'yyyy-MM') ORDER BY ym;

-- Q6 Stockout rate and inventory value by warehouse (latest month)
SELECT w.warehouse_name, SUM(CASE WHEN i.closing_stock=0 THEN 1 ELSE 0 END)*100.0/COUNT(*) stockout_pct,
 SUM(i.closing_stock*pr.unit_cost) inventory_value
FROM fact_inventory_monthly i JOIN dim_warehouse w ON w.warehouse_id=i.warehouse_id
JOIN dim_product pr ON pr.product_id=i.product_id
WHERE i.month_end=(SELECT MAX(month_end) FROM fact_inventory_monthly) GROUP BY w.warehouse_name;

-- Q7 Forecast error (MAPE) by category
SELECT pr.category, AVG(ABS(i.actual_demand-i.demand_forecast)*1.0/NULLIF(i.actual_demand,0))*100 mape_pct
FROM fact_inventory_monthly i JOIN dim_product pr ON pr.product_id=i.product_id GROUP BY pr.category;

-- Q8 Rank suppliers by OTIF within country (window function)
WITH t AS (SELECT s.country, s.supplier_name,
 SUM(CASE WHEN p.received_date<=p.promised_date AND p.qty_received>=p.qty_ordered THEN 1 ELSE 0 END)*100.0/COUNT(*) otif
 FROM fact_purchase_orders p JOIN dim_supplier s ON s.supplier_id=p.supplier_id GROUP BY s.country,s.supplier_name)
SELECT *, RANK() OVER (PARTITION BY country ORDER BY otif DESC) rnk FROM t;

-- Q9 Products with highest shortage (qty ordered - qty received)
SELECT TOP 10 pr.product_name, SUM(p.qty_ordered-p.qty_received) shortage_units
FROM fact_purchase_orders p JOIN dim_product pr ON pr.product_id=p.product_id
GROUP BY pr.product_name ORDER BY shortage_units DESC;
