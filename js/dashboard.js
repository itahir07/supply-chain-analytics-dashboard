(() => {
  const MONTHS = [
    "2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06",
    "2026-07", "2026-08", "2026-09", "2026-10", "2026-11", "2026-12",
  ];
  const MONTH_LABELS = {
    "2026-01": "Jan 2026", "2026-02": "Feb 2026", "2026-03": "Mar 2026",
    "2026-04": "Apr 2026", "2026-05": "May 2026", "2026-06": "Jun 2026",
    "2026-07": "Jul 2026", "2026-08": "Aug 2026", "2026-09": "Sep 2026",
    "2026-10": "Oct 2026", "2026-11": "Nov 2026", "2026-12": "Dec 2026",
  };
  const COUNTRY_POS = {
    USA: { x: 168, y: 118 },
    Mexico: { x: 188, y: 158 },
    Germany: { x: 478, y: 96 },
    India: { x: 612, y: 168 },
    China: { x: 668, y: 132 },
    Vietnam: { x: 688, y: 176 },
  };
  const COLORS = {
    primary: "#245D6A",
    secondary: "#6D93C8",
    accent: "#2FE7E4",
    target: "#C0392B",
    fill: "rgba(47, 231, 228, 0.28)",
  };

  const state = {
    page: "executive",
    category: "",
    warehouse: "",
    supplier: "",
    country: "",
    from: "2026-01",
    to: "2026-12",
    data: null,
    charts: {},
  };

  const $ = (id) => document.getElementById(id);

  function parseCSV(text) {
    const rows = [];
    let row = [];
    let cell = "";
    let inQuotes = false;
    for (let i = 0; i < text.length; i += 1) {
      const ch = text[i];
      const next = text[i + 1];
      if (inQuotes) {
        if (ch === '"' && next === '"') {
          cell += '"';
          i += 1;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          cell += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        row.push(cell);
        cell = "";
      } else if (ch === "\n") {
        row.push(cell);
        rows.push(row);
        row = [];
        cell = "";
      } else if (ch !== "\r") {
        cell += ch;
      }
    }
    if (cell.length || row.length) {
      row.push(cell);
      rows.push(row);
    }
    const headers = rows.shift().map((h) => h.trim());
    return rows
      .filter((r) => r.some((v) => String(v).trim() !== ""))
      .map((r) => {
        const obj = {};
        headers.forEach((h, idx) => {
          obj[h] = r[idx] == null ? "" : String(r[idx]).trim();
        });
        return obj;
      });
  }

  async function loadCSV(path) {
    const res = await fetch(path);
    if (!res.ok) throw new Error(`Failed to load ${path}: ${res.status}`);
    return parseCSV(await res.text());
  }

  function daysBetween(a, b) {
    const ms = Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`);
    return Math.round(ms / 86400000);
  }

  function monthOf(dateStr) {
    return dateStr.slice(0, 7);
  }

  function inMonthRange(dateStr) {
    const m = monthOf(dateStr);
    return m >= state.from && m <= state.to;
  }

  function num(v) {
    return Number(v);
  }

  function divide(n, d) {
    return d ? n / d : null;
  }

  function fmtInt(v) {
    if (v == null || Number.isNaN(v)) return "—";
    return Math.round(v).toLocaleString("en-IN");
  }

  function fmtNum(v, digits = 2) {
    if (v == null || Number.isNaN(v)) return "—";
    return v.toLocaleString("en-IN", {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    });
  }

  function fmtPct(v, digits = 1) {
    if (v == null || Number.isNaN(v)) return "—";
    return `${(v * 100).toFixed(digits)}%`;
  }

  function fmtINR(v, digits = 2) {
    if (v == null || Number.isNaN(v)) return "—";
    return `₹${fmtNum(v, digits)}`;
  }

  function enrich(raw) {
    const products = new Map(raw.products.map((p) => [Number(p.product_id), {
      ...p,
      product_id: Number(p.product_id),
      unit_cost: num(p.unit_cost),
      unit_price: num(p.unit_price),
    }]));
    const suppliers = new Map(raw.suppliers.map((s) => [Number(s.supplier_id), {
      ...s,
      supplier_id: Number(s.supplier_id),
      reliability: num(s.reliability),
    }]));
    const warehouses = new Map(raw.warehouses.map((w) => [Number(w.warehouse_id), {
      ...w,
      warehouse_id: Number(w.warehouse_id),
    }]));

    const pos = raw.pos.map((r) => {
      const product = products.get(Number(r.product_id));
      const supplier = suppliers.get(Number(r.supplier_id));
      const warehouse = warehouses.get(Number(r.warehouse_id));
      const received = r.received_date;
      const promised = r.promised_date;
      const qtyOrdered = num(r.qty_ordered);
      const qtyReceived = num(r.qty_received);
      const isOnTime = received && promised && received <= promised ? 1 : 0;
      const isOtif = isOnTime && qtyReceived >= qtyOrdered ? 1 : 0;
      return {
        po_id: Number(r.po_id),
        supplier_id: Number(r.supplier_id),
        product_id: Number(r.product_id),
        warehouse_id: Number(r.warehouse_id),
        order_date: r.order_date,
        promised_date: promised,
        received_date: received,
        qty_ordered: qtyOrdered,
        qty_received: qtyReceived,
        freight_cost: num(r.freight_cost),
        is_otif: isOtif,
        is_on_time: isOnTime,
        lead_time: received ? daysBetween(r.order_date, received) : null,
        category: product.category,
        product_name: product.product_name,
        supplier_name: supplier.supplier_name,
        country: supplier.country,
        warehouse_name: warehouse.warehouse_name,
        region: warehouse.region,
      };
    });

    const sos = raw.sos.map((r) => {
      const product = products.get(Number(r.product_id));
      const warehouse = warehouses.get(Number(r.warehouse_id));
      return {
        so_id: Number(r.so_id),
        product_id: Number(r.product_id),
        warehouse_id: Number(r.warehouse_id),
        order_date: r.order_date,
        promised_date: r.promised_date,
        delivered_date: r.delivered_date,
        qty_ordered: num(r.qty_ordered),
        qty_shipped: num(r.qty_shipped),
        ship_delay_days: num(r.ship_delay_days),
        category: product.category,
        product_name: product.product_name,
        unit_cost: product.unit_cost,
        warehouse_name: warehouse.warehouse_name,
        region: warehouse.region,
      };
    });

    const inv = raw.inv.map((r) => {
      const product = products.get(Number(r.product_id));
      const warehouse = warehouses.get(Number(r.warehouse_id));
      const closing = num(r.closing_stock);
      return {
        product_id: Number(r.product_id),
        warehouse_id: Number(r.warehouse_id),
        month_end: r.month_end,
        closing_stock: closing,
        demand_forecast: num(r.demand_forecast),
        actual_demand: num(r.actual_demand),
        category: product.category,
        product_name: product.product_name,
        unit_cost: product.unit_cost,
        inventory_value: closing * product.unit_cost,
        warehouse_name: warehouse.warehouse_name,
        region: warehouse.region,
      };
    });

    return {
      products: [...products.values()],
      suppliers: [...suppliers.values()],
      warehouses: [...warehouses.values()],
      pos,
      sos,
      inv,
    };
  }

  function filteredPO() {
    return state.data.pos.filter((r) => {
      if (state.category && r.category !== state.category) return false;
      if (state.warehouse && String(r.warehouse_id) !== state.warehouse) return false;
      if (state.supplier && String(r.supplier_id) !== state.supplier) return false;
      if (state.country && r.country !== state.country) return false;
      return inMonthRange(r.order_date);
    });
  }

  function filteredSO() {
    return state.data.sos.filter((r) => {
      if (state.category && r.category !== state.category) return false;
      if (state.warehouse && String(r.warehouse_id) !== state.warehouse) return false;
      return inMonthRange(r.order_date);
    });
  }

  function filteredInv() {
    return state.data.inv.filter((r) => {
      if (state.category && r.category !== state.category) return false;
      if (state.warehouse && String(r.warehouse_id) !== state.warehouse) return false;
      return inMonthRange(r.month_end);
    });
  }

  function kpis() {
    const pos = filteredPO();
    const sos = filteredSO();
    const inv = filteredInv();

    const totalPOs = pos.length;
    const otif = divide(pos.reduce((s, r) => s + r.is_otif, 0), totalPOs);
    const delivered = pos.filter((r) => r.received_date).length;
    const onTime = divide(pos.reduce((s, r) => s + r.is_on_time, 0), delivered);
    const leads = pos.filter((r) => r.lead_time != null).map((r) => r.lead_time);
    const avgLead = leads.length ? leads.reduce((s, v) => s + v, 0) / leads.length : null;
    const qtyOrdered = pos.reduce((s, r) => s + r.qty_ordered, 0);
    const qtyReceived = pos.reduce((s, r) => s + r.qty_received, 0);
    const poFill = divide(qtyReceived, qtyOrdered);
    const freight = pos.reduce((s, r) => s + r.freight_cost, 0);
    const freightPerUnit = divide(freight, qtyReceived);
    const soOrdered = sos.reduce((s, r) => s + r.qty_ordered, 0);
    const soShipped = sos.reduce((s, r) => s + r.qty_shipped, 0);
    const orderFill = divide(soShipped, soOrdered);
    const lateOrders = sos.filter((r) => r.delivered_date && r.delivered_date > r.promised_date).length;
    const inventoryValue = inv.reduce((s, r) => s + r.inventory_value, 0);
    const stockoutRate = divide(inv.filter((r) => r.closing_stock === 0).length, inv.length);
    const mapeRows = inv.filter((r) => r.actual_demand !== 0);
    const mape = mapeRows.length
      ? mapeRows.reduce((s, r) => s + Math.abs(r.actual_demand - r.demand_forecast) / r.actual_demand, 0) / mapeRows.length
      : null;
    const accuracy = mape == null ? null : 1 - mape;
    const cogs = sos.reduce((s, r) => s + r.qty_shipped * r.unit_cost, 0);
    const months = [...new Set(inv.map((r) => r.month_end))];
    const avgInv = months.length
      ? months.reduce((s, m) => s + inv.filter((r) => r.month_end === m).reduce((a, r) => a + r.inventory_value, 0), 0) / months.length
      : null;
    const turnover = divide(cogs, avgInv);
    const otifVsTarget = otif == null ? null : otif - 0.95;

    return {
      totalPOs, otif, onTime, avgLead, poFill, freight, freightPerUnit,
      orderFill, lateOrders, inventoryValue, stockoutRate, mape, accuracy,
      cogs, turnover, otifVsTarget, delivered,
    };
  }

  function groupBy(rows, keyFn) {
    const map = new Map();
    rows.forEach((r) => {
      const key = keyFn(r);
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(r);
    });
    return map;
  }

  function destroyChart(id) {
    if (state.charts[id]) {
      state.charts[id].destroy();
      delete state.charts[id];
    }
  }

  function makeChart(id, config) {
    destroyChart(id);
    const canvas = $(id);
    if (!canvas) return;
    state.charts[id] = new Chart(canvas, config);
  }

  function kpiCard(id, label, value, hint, tone) {
    return `<article class="kpi-card ${tone || ""}" data-kpi="${id}">
      <div class="label">${label}</div>
      <div class="value">${value}</div>
      ${hint ? `<div class="hint">${hint}</div>` : ""}
    </article>`;
  }

  function renderKPICards(metrics) {
    $("kpi-executive").innerHTML = [
      kpiCard("total-pos", "Total POs", fmtInt(metrics.totalPOs), "COUNTROWS of purchase orders"),
      kpiCard("otif", "OTIF %", fmtPct(metrics.otif), "On time and in full", metrics.otif != null && metrics.otif < 0.95 ? "alert" : "good"),
      kpiCard("on-time", "On-Time Delivery %", fmtPct(metrics.onTime), "Received on or before promise date"),
      kpiCard("late-orders", "Late Orders", fmtInt(metrics.lateOrders), "Sales orders delivered after promise"),
      kpiCard("freight-unit", "Freight Cost per Unit", fmtINR(metrics.freightPerUnit), "Freight ÷ qty received"),
      kpiCard("turnover", "Inventory Turnover", fmtNum(metrics.turnover, 2), "COGS ÷ average monthly inventory"),
      kpiCard("otif-target", "OTIF vs Target", fmtPct(metrics.otifVsTarget, 2), "OTIF % − 95% target", metrics.otifVsTarget != null && metrics.otifVsTarget < 0 ? "alert" : "good"),
      kpiCard("inv-value", "Inventory Value", fmtINR(metrics.inventoryValue), "Σ closing stock × unit cost"),
    ].join("");

    $("kpi-supplier").innerHTML = [
      kpiCard("avg-lead", "Average Lead Time", metrics.avgLead == null ? "—" : `${fmtNum(metrics.avgLead, 1)} days`, "Order date to received date"),
      kpiCard("po-fill", "PO Fill Rate %", fmtPct(metrics.poFill), "Qty received ÷ qty ordered"),
      kpiCard("supplier-otif", "OTIF %", fmtPct(metrics.otif), "Supplier on-time in-full"),
      kpiCard("supplier-pos", "Total POs", fmtInt(metrics.totalPOs), "Filtered purchase orders"),
    ].join("");

    $("kpi-inventory").innerHTML = [
      kpiCard("inv-value-2", "Inventory Value", fmtINR(metrics.inventoryValue), "All filtered months"),
      kpiCard("stockout", "Stockout Rate %", fmtPct(metrics.stockoutRate), "Product-warehouse months at zero"),
      kpiCard("mape", "Forecast MAPE %", fmtPct(metrics.mape), "Mean absolute percent error"),
      kpiCard("accuracy", "Forecast Accuracy %", fmtPct(metrics.accuracy, 2), "1 − MAPE"),
      kpiCard("cogs", "COGS", fmtINR(metrics.cogs), "Qty shipped × unit cost"),
      kpiCard("turnover-2", "Inventory Turnover", fmtNum(metrics.turnover, 2), "COGS ÷ average inventory"),
    ].join("");

    $("kpi-sales").innerHTML = [
      kpiCard("order-fill", "Order Fill Rate %", fmtPct(metrics.orderFill), "Qty shipped ÷ qty ordered"),
      kpiCard("sales-ontime", "On-Time Delivery %", fmtPct(metrics.onTime), "PO receipts on or before promise"),
      kpiCard("sales-late", "Late Orders", fmtInt(metrics.lateOrders), "Customer deliveries after promise"),
      kpiCard("freight-total", "Total Freight Cost", fmtINR(metrics.freight), "Sum of PO freight"),
      kpiCard("sales-freight-unit", "Freight Cost per Unit", fmtINR(metrics.freightPerUnit), "Freight ÷ qty received"),
    ].join("");
  }

  function monthSeries(rows, dateField) {
    return MONTHS.filter((m) => m >= state.from && m <= state.to).map((m) => ({
      month: m,
      rows: rows.filter((r) => monthOf(r[dateField]) === m),
    }));
  }

  function renderExecutiveCharts() {
    const pos = filteredPO();
    const inv = filteredInv();
    const series = monthSeries(pos, "order_date");
    makeChart("chart-otif-trend", {
      type: "line",
      data: {
        labels: series.map((s) => MONTH_LABELS[s.month]),
        datasets: [
          {
            label: "OTIF %",
            data: series.map((s) => {
              const v = divide(s.rows.reduce((a, r) => a + r.is_otif, 0), s.rows.length);
              return v == null ? null : +(v * 100).toFixed(2);
            }),
            borderColor: COLORS.primary,
            backgroundColor: COLORS.fill,
            tension: 0.3,
            fill: true,
            pointRadius: 4,
          },
          {
            label: "95% target",
            data: series.map(() => 95),
            borderColor: COLORS.target,
            borderDash: [6, 4],
            pointRadius: 0,
            fill: false,
          },
        ],
      },
      options: chartOptions({ yTitle: "OTIF %", yMax: 100 }),
    });

    const warehouses = state.data.warehouses
      .filter((w) => !state.warehouse || String(w.warehouse_id) === state.warehouse);
    makeChart("chart-inv-warehouse", {
      type: "bar",
      data: {
        labels: warehouses.map((w) => w.warehouse_name),
        datasets: [{
          label: "Inventory Value",
          data: warehouses.map((w) => inv.filter((r) => r.warehouse_id === w.warehouse_id)
            .reduce((s, r) => s + r.inventory_value, 0)),
          backgroundColor: [COLORS.primary, COLORS.secondary, COLORS.accent, "#3E8E9A"],
          borderRadius: 8,
        }],
      },
      options: chartOptions({ yTitle: "Inventory value (₹)" }),
    });
  }

  function supplierStats({ ignoreCountry = false } = {}) {
    const pos = state.data.pos.filter((r) => {
      if (state.category && r.category !== state.category) return false;
      if (state.warehouse && String(r.warehouse_id) !== state.warehouse) return false;
      if (state.supplier && String(r.supplier_id) !== state.supplier) return false;
      if (!ignoreCountry && state.country && r.country !== state.country) return false;
      return inMonthRange(r.order_date);
    });
    const grouped = groupBy(pos, (r) => r.supplier_id);
    return state.data.suppliers
      .filter((s) => !state.supplier || String(s.supplier_id) === state.supplier)
      .filter((s) => ignoreCountry || !state.country || s.country === state.country)
      .map((s) => {
        const rows = grouped.get(s.supplier_id) || [];
        const leads = rows.filter((r) => r.lead_time != null).map((r) => r.lead_time);
        return {
          ...s,
          totalPOs: rows.length,
          otif: divide(rows.reduce((a, r) => a + r.is_otif, 0), rows.length),
          onTime: divide(rows.reduce((a, r) => a + r.is_on_time, 0), rows.filter((r) => r.received_date).length),
          avgLead: leads.length ? leads.reduce((a, v) => a + v, 0) / leads.length : null,
          poFill: divide(rows.reduce((a, r) => a + r.qty_received, 0), rows.reduce((a, r) => a + r.qty_ordered, 0)),
        };
      })
      .filter((s) => s.totalPOs > 0 || (!state.category && !state.warehouse && !state.supplier && !state.country));
  }

  function renderSupplierPage() {
    const stats = supplierStats().slice().sort((a, b) => (a.otif ?? 1) - (b.otif ?? 1));
    makeChart("chart-otif-supplier", {
      type: "bar",
      data: {
        labels: stats.map((s) => s.supplier_name),
        datasets: [{
          label: "OTIF %",
          data: stats.map((s) => (s.otif == null ? 0 : +(s.otif * 100).toFixed(2))),
          backgroundColor: stats.map((s) => (s.otif != null && s.otif < 0.75 ? "#C0392B" : COLORS.primary)),
          borderRadius: 8,
        }],
      },
      options: {
        ...chartOptions({ xTitle: "OTIF %" }),
        indexAxis: "y",
        onClick: (_, elements) => {
          if (!elements.length) return;
          const supplier = stats[elements[0].index];
          $("filter-supplier").value = String(supplier.supplier_id);
          state.supplier = String(supplier.supplier_id);
          state.country = "";
          render();
        },
      },
    });

    const scatterColors = ["#245D6A", "#6D93C8", "#2FE7E4", "#C0392B", "#3E8E9A", "#8E6C88", "#D4A017", "#4C6A92"];
    makeChart("chart-lead-otif", {
      type: "bubble",
      data: {
        datasets: stats.map((s, i) => ({
          label: s.supplier_name,
          data: [{
            x: s.avgLead == null ? 0 : +s.avgLead.toFixed(2),
            y: s.otif == null ? 0 : +(s.otif * 100).toFixed(2),
            r: Math.max(6, Math.sqrt(s.totalPOs) / 1.6),
          }],
          backgroundColor: scatterColors[i % scatterColors.length],
        })),
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: "bottom", labels: { boxWidth: 10 } } },
        scales: {
          x: { title: { display: true, text: "Average lead time (days)" } },
          y: { title: { display: true, text: "OTIF %" }, min: 50, max: 100 },
        },
      },
    });

    const tableRows = stats.slice().sort((a, b) => a.supplier_name.localeCompare(b.supplier_name));
    $("table-supplier").innerHTML = `<table>
      <thead><tr>
        <th>Supplier</th><th>Country</th><th>Total POs</th><th>OTIF %</th>
        <th>On-Time %</th><th>Avg Lead Time</th><th>PO Fill Rate %</th>
      </tr></thead>
      <tbody>
        ${tableRows.map((s) => `<tr class="${s.otif != null && s.otif < 0.75 ? "low-otif" : ""}">
          <td>${s.supplier_name}</td>
          <td>${s.country}</td>
          <td>${fmtInt(s.totalPOs)}</td>
          <td>${fmtPct(s.otif)}</td>
          <td>${fmtPct(s.onTime)}</td>
          <td>${s.avgLead == null ? "—" : fmtNum(s.avgLead, 1)}</td>
          <td>${fmtPct(s.poFill)}</td>
        </tr>`).join("")}
      </tbody>
    </table>`;

    renderMap(supplierStats({ ignoreCountry: true }));
  }

  function renderMap(stats) {
    const byCountry = groupBy(stats, (s) => s.country);
    const countries = [...byCountry.entries()].map(([country, rows]) => {
      const totalPOs = rows.reduce((s, r) => s + r.totalPOs, 0);
      const otif = divide(rows.reduce((s, r) => s + (r.otif || 0) * r.totalPOs, 0), totalPOs);
      const avgLead = divide(rows.reduce((s, r) => s + (r.avgLead || 0) * r.totalPOs, 0), totalPOs);
      return { country, totalPOs, otif, avgLead, suppliers: rows.map((r) => r.supplier_name).join(", ") };
    });
    const maxPOs = Math.max(1, ...countries.map((c) => c.totalPOs));

    const bubbles = countries.map((c) => {
      const pos = COUNTRY_POS[c.country] || { x: 400, y: 150 };
      const r = 10 + (c.totalPOs / maxPOs) * 18;
      const active = state.country === c.country;
      return `<g class="country-bubble" data-country="${c.country}" style="cursor:pointer">
        <circle cx="${pos.x}" cy="${pos.y}" r="${r}" fill="${active ? "#245D6A" : "#2FE7E4"}" fill-opacity="0.85" stroke="#245D6A" stroke-width="2"></circle>
        <text x="${pos.x}" y="${pos.y + r + 14}" text-anchor="middle" font-size="11" fill="#245D6A" font-weight="700">${c.country}</text>
        <title>${c.country}: ${c.suppliers} · ${c.totalPOs} POs · OTIF ${fmtPct(c.otif)} · Lead ${fmtNum(c.avgLead, 1)} days</title>
      </g>`;
    }).join("");

    $("supplier-map").innerHTML = `
      <svg class="map-svg" viewBox="0 0 860 280" role="img" aria-label="Supplier countries sized by purchase orders">
        <rect x="0" y="0" width="860" height="280" fill="#eef7f7"></rect>
        <ellipse cx="190" cy="140" rx="120" ry="70" fill="#d5e6e8"></ellipse>
        <ellipse cx="250" cy="210" rx="50" ry="28" fill="#d5e6e8"></ellipse>
        <ellipse cx="470" cy="110" rx="70" ry="40" fill="#d5e6e8"></ellipse>
        <ellipse cx="500" cy="175" rx="55" ry="48" fill="#d5e6e8"></ellipse>
        <ellipse cx="640" cy="140" rx="110" ry="62" fill="#d5e6e8"></ellipse>
        <ellipse cx="720" cy="210" rx="40" ry="22" fill="#d5e6e8"></ellipse>
        ${bubbles}
      </svg>
      <div class="map-legend">
        ${countries.map((c) => `<button type="button" class="map-chip ${state.country === c.country ? "active" : ""}" data-country="${c.country}">
          ${c.country} · ${fmtInt(c.totalPOs)} POs · OTIF ${fmtPct(c.otif)}
        </button>`).join("")}
      </div>`;

    $("supplier-map").querySelectorAll("[data-country]").forEach((el) => {
      el.addEventListener("click", () => {
        const country = el.getAttribute("data-country");
        state.country = state.country === country ? "" : country;
        state.supplier = "";
        $("filter-supplier").value = "";
        render();
      });
    });
  }

  function renderInventoryPage() {
    const inv = filteredInv();
    const categories = [...new Set(state.data.products.map((p) => p.category))]
      .filter((c) => !state.category || c === state.category)
      .sort();

    makeChart("chart-inv-category", {
      type: "bar",
      data: {
        labels: categories,
        datasets: [{
          label: "Inventory Value",
          data: categories.map((c) => inv.filter((r) => r.category === c).reduce((s, r) => s + r.inventory_value, 0)),
          backgroundColor: COLORS.secondary,
          borderRadius: 8,
        }],
      },
      options: chartOptions({ yTitle: "Inventory value (₹)" }),
    });

    const series = monthSeries(inv, "month_end");
    makeChart("chart-forecast-actual", {
      type: "line",
      data: {
        labels: series.map((s) => MONTH_LABELS[s.month]),
        datasets: [
          {
            label: "Forecast demand",
            data: series.map((s) => s.rows.reduce((a, r) => a + r.demand_forecast, 0)),
            borderColor: COLORS.secondary,
            backgroundColor: "transparent",
            tension: 0.3,
          },
          {
            label: "Actual demand",
            data: series.map((s) => s.rows.reduce((a, r) => a + r.actual_demand, 0)),
            borderColor: COLORS.primary,
            backgroundColor: "transparent",
            tension: 0.3,
          },
        ],
      },
      options: {
        ...chartOptions({ yTitle: "Units" }),
        scales: {
          x: { ticks: { maxRotation: 0 } },
          y: { title: { display: true, text: "Units" }, beginAtZero: false },
        },
      },
    });

    makeChart("chart-accuracy-category", {
      type: "bar",
      data: {
        labels: categories,
        datasets: [{
          label: "Forecast Accuracy %",
          data: categories.map((c) => {
            const rows = inv.filter((r) => r.category === c && r.actual_demand !== 0);
            if (!rows.length) return 0;
            const mape = rows.reduce((s, r) => s + Math.abs(r.actual_demand - r.demand_forecast) / r.actual_demand, 0) / rows.length;
            return +((1 - mape) * 100).toFixed(2);
          }),
          backgroundColor: COLORS.primary,
          borderRadius: 8,
        }],
      },
      options: {
        ...chartOptions({ xTitle: "Forecast accuracy %" }),
        indexAxis: "y",
      },
    });

    const products = state.data.products
      .filter((p) => !state.category || p.category === state.category)
      .slice()
      .sort((a, b) => a.product_id - b.product_id);
    const warehouses = state.data.warehouses
      .filter((w) => !state.warehouse || String(w.warehouse_id) === state.warehouse);

    const heat = (rate) => {
      if (rate == null) return "#f4f7f7";
      const t = Math.min(1, rate / 0.2);
      const r = Math.round(255 - t * 80);
      const g = Math.round(255 - t * 180);
      const b = Math.round(255 - t * 180);
      return `rgb(${r},${g},${b})`;
    };

    $("stockout-matrix").innerHTML = `<table class="heatmap">
      <thead><tr><th>Product</th>${warehouses.map((w) => `<th>${w.warehouse_name}</th>`).join("")}</tr></thead>
      <tbody>
        ${products.map((p) => `<tr>
          <td>${p.product_name}</td>
          ${warehouses.map((w) => {
            const rows = inv.filter((r) => r.product_id === p.product_id && r.warehouse_id === w.warehouse_id);
            const rate = divide(rows.filter((r) => r.closing_stock === 0).length, rows.length);
            return `<td class="heat" style="background:${heat(rate)}">${fmtPct(rate)}</td>`;
          }).join("")}
        </tr>`).join("")}
      </tbody>
    </table>`;
  }

  function renderSalesPage() {
    const pos = filteredPO();
    const sos = filteredSO();
    const series = monthSeries(pos, "order_date");
    makeChart("chart-freight-trend", {
      type: "line",
      data: {
        labels: series.map((s) => MONTH_LABELS[s.month]),
        datasets: [{
          label: "Freight cost per unit",
          data: series.map((s) => {
            const freight = s.rows.reduce((a, r) => a + r.freight_cost, 0);
            const qty = s.rows.reduce((a, r) => a + r.qty_received, 0);
            const v = divide(freight, qty);
            return v == null ? null : +v.toFixed(4);
          }),
          borderColor: COLORS.primary,
          backgroundColor: COLORS.fill,
          fill: true,
          tension: 0.3,
        }],
      },
      options: chartOptions({ yTitle: "₹ per unit" }),
    });

    const warehouses = state.data.warehouses
      .filter((w) => !state.warehouse || String(w.warehouse_id) === state.warehouse);
    makeChart("chart-late-warehouse", {
      type: "bar",
      data: {
        labels: warehouses.map((w) => w.warehouse_name),
        datasets: [{
          label: "Late orders",
          data: warehouses.map((w) => sos.filter((r) => r.warehouse_id === w.warehouse_id && r.delivered_date > r.promised_date).length),
          backgroundColor: COLORS.secondary,
          borderRadius: 8,
        }],
      },
      options: chartOptions({ yTitle: "Late orders" }),
    });

    const categories = [...new Set(state.data.products.map((p) => p.category))]
      .filter((c) => !state.category || c === state.category)
      .sort();
    makeChart("chart-ordered-received", {
      type: "bar",
      data: {
        labels: categories,
        datasets: [
          {
            label: "Qty ordered",
            data: categories.map((c) => pos.filter((r) => r.category === c).reduce((s, r) => s + r.qty_ordered, 0)),
            backgroundColor: COLORS.primary,
            borderRadius: 6,
          },
          {
            label: "Qty received",
            data: categories.map((c) => pos.filter((r) => r.category === c).reduce((s, r) => s + r.qty_received, 0)),
            backgroundColor: COLORS.accent,
            borderRadius: 6,
          },
        ],
      },
      options: chartOptions({ yTitle: "Units" }),
    });

    $("table-warehouse").innerHTML = `<table>
      <thead><tr>
        <th>Warehouse</th><th>Region</th><th>Order Fill Rate %</th><th>On-Time Delivery %</th>
        <th>Late Orders</th><th>Total Freight Cost</th><th>Freight Cost per Unit</th>
      </tr></thead>
      <tbody>
        ${warehouses.map((w) => {
          const wSO = sos.filter((r) => r.warehouse_id === w.warehouse_id);
          const wPO = pos.filter((r) => r.warehouse_id === w.warehouse_id);
          const fill = divide(wSO.reduce((s, r) => s + r.qty_shipped, 0), wSO.reduce((s, r) => s + r.qty_ordered, 0));
          const onTime = divide(wPO.reduce((s, r) => s + r.is_on_time, 0), wPO.filter((r) => r.received_date).length);
          const late = wSO.filter((r) => r.delivered_date > r.promised_date).length;
          const freight = wPO.reduce((s, r) => s + r.freight_cost, 0);
          const fpu = divide(freight, wPO.reduce((s, r) => s + r.qty_received, 0));
          return `<tr>
            <td>${w.warehouse_name}</td>
            <td>${w.region}</td>
            <td>${fmtPct(fill)}</td>
            <td>${fmtPct(onTime)}</td>
            <td>${fmtInt(late)}</td>
            <td>${fmtINR(freight)}</td>
            <td>${fmtINR(fpu)}</td>
          </tr>`;
        }).join("")}
      </tbody>
    </table>`;
  }

  function chartOptions({ yTitle, xTitle, yMax } = {}) {
    return {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { position: "bottom" } },
      scales: {
        x: { title: xTitle ? { display: true, text: xTitle } : undefined, ticks: { maxRotation: 0 } },
        y: {
          title: yTitle ? { display: true, text: yTitle } : undefined,
          beginAtZero: yMax == null,
          max: yMax,
        },
      },
    };
  }

  function setPage(page) {
    state.page = page;
    document.querySelectorAll(".tab").forEach((tab) => {
      const active = tab.dataset.page === page;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", active ? "true" : "false");
    });
    document.querySelectorAll(".page").forEach((section) => {
      const active = section.dataset.page === page;
      section.classList.toggle("active", active);
      section.hidden = !active;
    });
    render();
  }

  function render() {
    if (!state.data) return;
    const metrics = kpis();
    renderKPICards(metrics);
    if (state.page === "executive") renderExecutiveCharts();
    if (state.page === "supplier") renderSupplierPage();
    if (state.page === "inventory") renderInventoryPage();
    if (state.page === "sales") renderSalesPage();
    window.__DASHBOARD_METRICS__ = metrics;
    window.__DASHBOARD_READY__ = true;
  }

  function fillFilters() {
    const categories = [...new Set(state.data.products.map((p) => p.category))].sort();
    categories.forEach((c) => {
      $("filter-category").insertAdjacentHTML("beforeend", `<option value="${c}">${c}</option>`);
    });
    state.data.warehouses.forEach((w) => {
      $("filter-warehouse").insertAdjacentHTML("beforeend", `<option value="${w.warehouse_id}">${w.warehouse_name}</option>`);
    });
    state.data.suppliers.forEach((s) => {
      $("filter-supplier").insertAdjacentHTML("beforeend", `<option value="${s.supplier_id}">${s.supplier_name}</option>`);
    });
    MONTHS.forEach((m) => {
      $("filter-from").insertAdjacentHTML("beforeend", `<option value="${m}">${MONTH_LABELS[m]}</option>`);
      $("filter-to").insertAdjacentHTML("beforeend", `<option value="${m}">${MONTH_LABELS[m]}</option>`);
    });
    $("filter-from").value = state.from;
    $("filter-to").value = state.to;
  }

  function bindEvents() {
    document.querySelectorAll(".tab").forEach((tab) => {
      tab.addEventListener("click", () => setPage(tab.dataset.page));
    });
    $("filter-category").addEventListener("change", (e) => {
      state.category = e.target.value;
      render();
    });
    $("filter-warehouse").addEventListener("change", (e) => {
      state.warehouse = e.target.value;
      render();
    });
    $("filter-supplier").addEventListener("change", (e) => {
      state.supplier = e.target.value;
      state.country = "";
      render();
    });
    $("filter-from").addEventListener("change", (e) => {
      state.from = e.target.value;
      if (state.from > state.to) {
        state.to = state.from;
        $("filter-to").value = state.to;
      }
      render();
    });
    $("filter-to").addEventListener("change", (e) => {
      state.to = e.target.value;
      if (state.to < state.from) {
        state.from = state.to;
        $("filter-from").value = state.from;
      }
      render();
    });
    $("filter-reset").addEventListener("click", () => {
      state.category = "";
      state.warehouse = "";
      state.supplier = "";
      state.country = "";
      state.from = "2026-01";
      state.to = "2026-12";
      $("filter-category").value = "";
      $("filter-warehouse").value = "";
      $("filter-supplier").value = "";
      $("filter-from").value = state.from;
      $("filter-to").value = state.to;
      render();
    });
  }

  async function init() {
    const status = $("status");
    try {
      const [products, suppliers, warehouses, pos, sos, inv] = await Promise.all([
        loadCSV("./data/dim_product.csv"),
        loadCSV("./data/dim_supplier.csv"),
        loadCSV("./data/dim_warehouse.csv"),
        loadCSV("./data/fact_purchase_orders.csv"),
        loadCSV("./data/fact_sales_orders.csv"),
        loadCSV("./data/fact_inventory_monthly.csv"),
      ]);
      state.data = enrich({ products, suppliers, warehouses, pos, sos, inv });
      fillFilters();
      bindEvents();
      status.classList.add("hidden");
      render();
    } catch (err) {
      status.classList.add("error");
      status.textContent = `Unable to load dashboard data: ${err.message}`;
      console.error(err);
    }
  }

  window.__SUPPLY_CHAIN_DASHBOARD__ = { state, kpis, render, setPage };
  init();
})();
