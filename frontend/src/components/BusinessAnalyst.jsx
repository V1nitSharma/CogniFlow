import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://127.0.0.1:8000/api';

const BusinessAnalyst = ({ isRetailMode }) => {
  // Report states
  const [reportData, setReportData] = useState(null);
  const [loadingReport, setLoadingReport] = useState(false);
  const [reportError, setReportError] = useState(null);

  // Timeframe configurations
  const [selectedPeriod, setSelectedPeriod] = useState('30_days'); // '30_days', '90_days', 'full_2026', 'custom_month'
  const d = new Date();
  const [customMonth, setCustomMonth] = useState(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`); // Default to current month

  // Assistant states
  const [assistantMessages, setAssistantMessages] = useState([
    {
      sender: 'agent',
      text: "👋 Hi there! I'm your BA CHATBOT. I help you track how your store is doing financially—like highlighting money lost from empty shelves (stockout leaks), the cost of storing extra inventory (carrying costs), and soon-to-expire products (spoilage risk). How can I help you improve your store's profits today?",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  // Product metrics (for expiry calculations)
  const [productsList, setProductsList] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(false);

  // Helper to resolve dates for the report
  const getDatesForPeriod = (period, monthStr) => {
    const today = new Date(); // Fixed system current date context
    let start, end;

    if (period === '30_days') {
      end = new Date(today);
      start = new Date(today);
      start.setDate(today.getDate() - 30);
    } else if (period === '90_days') {
      end = new Date(today);
      start = new Date(today);
      start.setDate(today.getDate() - 90);
    } else if (period === 'full_2026') {
      const currentYear = new Date().getFullYear();
      start = new Date(`${currentYear}-01-01`);
      end = new Date(`${currentYear}-12-31`);
    } else if (period === 'custom_month') {
      const [year, month] = monthStr.split('-');
      start = new Date(parseInt(year), parseInt(month) - 1, 1);
      end = new Date(parseInt(year), parseInt(month), 0); // last day of month
    }

    const formatDate = (d) => {
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      return `${yyyy}-${mm}-${dd}`;
    };

    return {
      start_date: formatDate(start),
      end_date: formatDate(end)
    };
  };

  // Fetch report data
  const fetchReport = async () => {
    setLoadingReport(true);
    setReportError(null);
    const { start_date, end_date } = getDatesForPeriod(selectedPeriod, customMonth);
    try {
      const response = await axios.get(`${API_BASE_URL}/analyst/report`, {
        params: { start_date, end_date }
      });
      setReportData(response.data);
    } catch (err) {
      console.error('Error generating analyst report:', err);
      setReportError('Failed to compile operational report. Verify backend connection.');
    } finally {
      setLoadingReport(false);
    }
  };

  // Fetch products to aggregate expiry risks
  const fetchProductsData = async () => {
    setLoadingProducts(true);
    try {
      const response = await axios.get(`${API_BASE_URL}/products/`);
      setProductsList(response.data.products || []);
    } catch (err) {
      console.error('Error fetching products list:', err);
    } finally {
      setLoadingProducts(false);
    }
  };

  useEffect(() => {
    fetchReport();
    fetchProductsData();
  }, [selectedPeriod, customMonth]);

  // Aggregate expiry metrics from catalog products list using backend relative status
  const expiringItems = productsList.filter(p => p.expiry_status === 'CRITICAL' || p.expiry_status === 'WARNING');
  const totalExpiryRiskValue = expiringItems.reduce((acc, p) => acc + (p.stock_level * p.avg_price), 0);
  const totalInventoryValuation = productsList.reduce((acc, p) => acc + (p.stock_level * (p.avg_price || 0)), 0);
  const criticalExpiryItems = expiringItems.filter(p => p.expiry_status === 'CRITICAL');
  const warningExpiryItems = expiringItems.filter(p => p.expiry_status === 'WARNING');

  // Print function
  const handlePrintReport = () => {
    const printWindow = window.open('', '_blank');
    const { start_date, end_date } = getDatesForPeriod(selectedPeriod, customMonth);
    const formattedStart = new Date(start_date).toLocaleDateString();
    const formattedEnd = new Date(end_date).toLocaleDateString();
    
    const printHtml = `
      <html>
        <head>
          <title>Executive Financial Report - CogniFlow Swarm</title>
          <style>
            body { font-family: 'Segoe UI', Arial, sans-serif; color: #1e293b; line-height: 1.6; padding: 40px; background: #fff; }
            .header { border-bottom: 2px solid #3b82f6; padding-bottom: 20px; margin-bottom: 30px; display: flex; justify-content: space-between; align-items: center; }
            .metadata { font-size: 13px; color: #64748b; margin-top: 5px; }
            .kpi-container { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; margin-bottom: 30px; }
            .kpi-card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 15px; }
            .kpi-title { font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: 700; }
            .kpi-value { font-size: 20px; font-weight: 800; color: #0f172a; margin-top: 5px; }
            .section-title { font-size: 16px; font-weight: 700; color: #1e3a8a; border-left: 4px solid #3b82f6; padding-left: 10px; margin-top: 30px; margin-bottom: 15px; text-transform: uppercase; }
            table { width: 100%; border-collapse: collapse; margin-top: 10px; margin-bottom: 20px; }
            th { background: #f1f5f9; color: #475569; font-weight: 700; font-size: 12px; padding: 10px; border: 1px solid #e2e8f0; text-align: left; }
            td { padding: 10px; border: 1px solid #e2e8f0; font-size: 13px; }
            .alert-box { background: #fffbeb; border: 1px solid #fef3c7; color: #b45309; border-radius: 6px; padding: 12px; font-size: 13px; font-weight: 500; margin-bottom: 10px; }
            .footer { border-top: 1px solid #e2e8f0; margin-top: 40px; padding-top: 15px; text-align: center; font-size: 11px; color: #94a3b8; }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <h1 class="title">Store Financial Performance Report</h1>
              <div class="metadata">Timeframe: ${formattedStart} to ${formattedEnd} • Generated on ${new Date().toLocaleDateString()}</div>
            </div>
            <div style="font-weight: 900; color: #3b82f6; font-size: 20px;">CogniFlow Analytics</div>
          </div>
 
          <div class="kpi-container">
            <div class="kpi-card">
              <div class="kpi-title">Total Revenue</div>
              <div class="kpi-value">₹${(reportData?.metrics?.total_gross_revenue || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-title">Inventory Valuation</div>
              <div class="kpi-value">₹${totalInventoryValuation.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-title">Units Sold</div>
              <div class="kpi-value">${(reportData?.metrics?.total_units_sold || 0).toLocaleString()} Units</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-title">Average Store Margin</div>
              <div class="kpi-value">${reportData?.metrics?.average_store_margin_pct || 0}%</div>
            </div>
          </div>

          <div class="section-title">Critical Financial Leaks (Active Status)</div>
          <div class="kpi-container">
            <div class="kpi-card" style="border-left: 4px solid #ef4444;">
              <div class="kpi-title" style="color: #ef4444;">Stockout Revenue Leak</div>
              <div class="kpi-value" style="color: #b91c1c;">₹${(reportData?.metrics?.total_stockout_revenue_leak || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
              <div style="font-size: 10px; color: #7f1d1d; margin-top: 4px;">Potential margin lost over 7-day restocking delay</div>
            </div>
            <div class="kpi-card" style="border-left: 4px solid #f59e0b;">
              <div class="kpi-title" style="color: #d97706;">Overstock Carrying Costs</div>
              <div class="kpi-value" style="color: #b45309;">₹${(reportData?.metrics?.monthly_carrying_holding_cost || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/mo</div>
              <div style="font-size: 10px; color: #78350f; margin-top: 4px;">At 15% standard annual FMCG inventory penalty</div>
            </div>
            <div class="kpi-card" style="border-left: 4px solid #3b82f6;">
              <div class="kpi-title" style="color: #2563eb;">Expiry Spoilage Liabilities</div>
              <div class="kpi-value" style="color: #1d4ed8;">₹${totalExpiryRiskValue.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
              <div style="font-size: 10px; color: #1e3a8a; margin-top: 4px;">Capital tied in batches expiring within 30 days</div>
            </div>
          </div>

          <div class="section-title">Swarm Strategic Advisories</div>
          ${reportData?.analyst_advisory?.map(adv => `<div class="alert-box">${adv}</div>`).join('') || '<p>All parameters running at nominal efficiency.</p>'}

          <div class="section-title">Category Sales & Overhead Breakdowns</div>
          <table>
            <thead>
              <tr>
                <th>Category Name</th>
                <th>Units Sold</th>
                <th>Revenue Generated</th>
                <th>Avg Profit Margin</th>
                <th>Est. Holding Penalty / Mo</th>
              </tr>
            </thead>
            <tbody>
              ${reportData?.category_performance?.map(c => `
                <tr>
                  <td><strong>${c.category}</strong></td>
                  <td>${c.units_sold.toLocaleString()}</td>
                  <td>₹${c.revenue.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                  <td>${c.average_margin_pct}%</td>
                  <td style="color: ${c.estCarryingCost > 0 ? '#b45309' : 'inherit'}; font-weight: ${c.estCarryingCost > 0 ? '700' : 'normal'}">
                    ₹${c.estCarryingCost.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                </tr>
              `).join('') || '<tr><td colspan="5">No segment data recorded in this period.</td></tr>'}
            </tbody>
          </table>

          <div class="section-title">Active Shelf Expiry Risk Log</div>
          <table>
            <thead>
              <tr>
                <th>SKU</th>
                <th>Product Name</th>
                <th>Days to Expiration</th>
                <th>Warehouse Qty</th>
                <th>Total Spoilage Exposure</th>
                <th>Recommended Action</th>
              </tr>
            </thead>
            <tbody>
              ${expiringItems.slice(0, 15).map(item => {
                const isCritical = item.expiry_status === 'CRITICAL';
                const advice = isCritical ? "50% FLAT CLEARANCE MARKDOWN" : "25% DYNAMIC CASHBACK CLEARANCE";
                return `
                  <tr>
                    <td>#${item.product_id}</td>
                    <td>${item.product_name}</td>
                    <td style="color: ${isCritical ? '#b91c1c' : '#d97706'}; font-weight: 700;">${item.days_remaining} Days</td>
                    <td>${item.stock_level} Units</td>
                    <td>₹${(item.stock_level * item.avg_price).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                    <td style="color: #2563eb; font-weight: 600; font-size: 11px;">${advice}</td>
                  </tr>
                `;
              }).join('') || '<tr><td colspan="6">No critical expiring stocks in database.</td></tr>'}
            </tbody>
          </table>

          <div class="footer">
            Report verified and sealed by AnalystAgent (Financial Optimization swarm). Powered by CogniFlow Multi-Agent System.
          </div>
          <script>window.print();</script>
        </body>
      </html>
    `;
    printWindow.document.write(printHtml);
    printWindow.document.close();
  };

  // Simulate BA message triggers
  const triggerAssistantResponse = (textResponse) => {
    setIsTyping(true);
    setTimeout(() => {
      setAssistantMessages(prev => [
        ...prev,
        {
          sender: 'agent',
          text: textResponse,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
      setIsTyping(false);
    }, 1200);
  };

  // Helper: format currency in Indian locale
  const fmtCurrency = (val) => `₹${(val || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const fmtNum = (val) => (val || 0).toLocaleString('en-IN');

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    const userMsg = {
      sender: 'user',
      text: inputText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setAssistantMessages(prev => [...prev, userMsg]);
    const inputClean = inputText.toLowerCase().trim();
    setInputText('');

    // --- Helper match functions ---
    const has = (...words) => words.some(w => inputClean.includes(w));
    const isExplainQuery = has('explain', 'what is', 'how does', 'how do', 'formula', 'definition', 'define', 'meaning');

    let responseText = '';

    // =============================================
    // 1. GREETING
    // =============================================
    if (/^(hi|hello|hey|good morning|good afternoon|good evening|namaste|howdy|hola|greetings)\b/.test(inputClean)) {
      responseText = `👋 Hello! Welcome to the BA CHATBOT.

I'm your Business Analyst assistant for CogniFlow. I can help you with:

  📊  Revenue & sales performance
  📉  Stockout leak analysis
  📦  Carrying cost breakdowns
  🍎  Expiry & spoilage risks
  🏷️  Category-wise performance
  🔍  Product search & profiles
  🏆  Top sellers & dead stock
  📖  Explain any metric in simple terms

Just type your question or tap one of the quick action buttons above!`;
    }

    // =============================================
    // 2. FAREWELL / THANKS
    // =============================================
    else if (has('bye', 'goodbye', 'see you', 'take care', 'good night') || /^(thanks|thank you|thankyou|ty|thx)\b/.test(inputClean)) {
      const farewells = [
        `🙏 You're welcome! Feel free to come back anytime you need store insights. Keep those shelves stocked and profits growing!`,
        `😊 Happy to help! Remember — reducing stockouts and clearing expiring stock are the fastest ways to boost margins. See you next time!`,
        `👋 Glad I could assist! If you need more analysis later, I'll be right here. Have a productive day!`
      ];
      responseText = farewells[Math.floor(Math.random() * farewells.length)];
    }

    // =============================================
    // 3. IDENTITY / HELP
    // =============================================
    else if (has('who are you', 'what can you do', 'help', 'what do you do', 'capabilities', 'features', 'commands')) {
      responseText = `🤖 I'm the BA CHATBOT — your Business Analyst assistant inside CogniFlow.

Here's everything I can help with:

  FINANCIAL METRICS
  ─────────────────
  📊  "Show revenue" — Total sales, units sold, margins
  📉  "Stockout leaks" — Money lost from empty shelves
  📦  "Carrying costs" — Storage penalties for excess stock
  💰  "Margins" — Profit margin analysis

  INVENTORY INTELLIGENCE
  ──────────────────────
  🏆  "Top sellers" — Best-selling products
  🐌  "Dead stock" — Slowest-moving items
  🍎  "Expiry risks" — Items nearing expiration
  📋  "Categories" — Category-wise breakdown
  🔍  "Search [product name]" — Find any product
  💎  "Inventory valuation" — Total stock value

  EDUCATION
  ─────────
  📖  "Explain stockout leaks" — Simple analogies
  📖  "What is carrying cost?" — Plain-English explanations

Just type naturally — I understand many phrasings!`;
    }

    // =============================================
    // 4. COMPLIMENTS
    // =============================================
    else if (has('good job', 'great', 'awesome', 'amazing', 'well done', 'nice', 'excellent', 'fantastic', 'brilliant', 'perfect', 'love it', 'impressive')) {
      responseText = `😊 Thank you! I'm glad the insights are helpful.

My goal is to make store analytics feel simple and actionable. If there's anything else you'd like to explore — revenue trends, product risks, or category deep-dives — just ask!`;
    }

    // =============================================
    // 5. ABOUT PROJECT / COGNIFLOW
    // =============================================
    else if (has('cogniflow', 'about system', 'about project', 'about this', 'what is this system', 'about the system')) {
      responseText = `🧠 ABOUT COGNIFLOW
━━━━━━━━━━━━━━━━

CogniFlow is a Multi-Agent Swarm Intelligence system designed for retail store optimization. It uses specialized AI agents working together:

  🔹 Sales Agent — Tracks daily transactions & demand velocity
  🔹 Demand Agent — Forecasts future customer demand with ML models
  🔹 Inventory Agent — Monitors stock levels & triggers reorder alerts
  🔹 Pricing Agent — Detects anomalies & optimizes price points
  🔹 Promotion Agent — Auto-generates clearance campaigns
  🔹 Business Analyst (me!) — Translates all findings into financial impact

Together, these agents help store managers make smarter decisions, reduce waste, and maximize profitability.`;
    }

    // =============================================
    // 6. CONCEPT EXPLANATIONS (must check before generic metric queries)
    // =============================================
    else if (isExplainQuery) {
      if (has('leak', 'stockout', 'stock out', 'empty shelf', 'empty shelves')) {
        responseText = `📖 EXPLAINING: Stockout Margin Leak
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Imagine a customer walks into your store to buy cooking oil. The shelf is empty. They leave and buy from your competitor. You made ₹0.

Now imagine this happens every day for 7 days while you wait for the distributor to restock. That's 7 days of lost profit — not just lost sales, but lost MARGIN (the profit portion).

HOW WE CALCULATE IT:
  Lost Leak = Avg Daily Sales x Margin % x 7 days

Think of it like a leaking tap: each drop is a customer walking away. The faster you restock, the faster you plug the leak.

CURRENT STATUS: ${fmtNum(reportData?.metrics?.critical_stockout_count)} products are actively leaking ${fmtCurrency(reportData?.metrics?.total_stockout_revenue_leak)} in potential margin this week.`;
      } else if (has('carrying', 'holding', 'overstock', 'storage')) {
        responseText = `📖 EXPLAINING: Carrying Cost Penalty
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Buying inventory is not free after purchase. Keeping boxes in your backroom costs real money:

  1. FROZEN CASH — Your money is locked in unsold boxes. You can't use it for faster-selling items.
  2. WASTED SPACE — Dusty boxes take up room where hot sellers could sit.
  3. OVERHEAD — Electricity, refrigeration, security, insurance — all add up.

INDUSTRY STANDARD FORMULA:
  Monthly Cost = (Excess Stock Value) x 15% / 12

We flag any product holding more than 30 days of supply as "overstocked" and apply the standard 15% annual FMCG carrying penalty.

Think of it as paying "rent" for boxes that aren't earning their keep.

YOUR STORE: Currently paying ${fmtCurrency(reportData?.metrics?.monthly_carrying_holding_cost)}/month in carrying penalties.`;
      } else if (has('expiry', 'expire', 'spoilage', 'shelf life', 'spoil')) {
        responseText = `📖 EXPLAINING: Relative Expiry Safety Windows
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

You can't treat fresh milk (7-day shelf life) the same as canned soup (2-year shelf life). A flat "30-day warning" would flag milk as critical the moment it arrives!

Instead, CogniFlow uses RELATIVE thresholds based on each product's natural lifespan:

  🥛 Milk (short life) — Critical if < 2 days left
  🥫 Soup (long life) — Critical if < 30 days left

STATUS LEVELS:
  🔴 CRITICAL — Below 10% of shelf life remaining. Action: 50% flat markdown
  🟡 WARNING — Below 25% of shelf life remaining. Action: 25% cashback clearance
  🟢 SAFE — Plenty of shelf life remaining

YOUR STORE: ${criticalExpiryItems.length} critical + ${warningExpiryItems.length} warning items = ${fmtCurrency(totalExpiryRiskValue)} at risk.`;
      } else if (has('margin', 'profit')) {
        responseText = `📖 EXPLAINING: Store Margin / Profit Margin
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Margin is the percentage of each sale that becomes actual profit after costs.

SIMPLE EXAMPLE:
  You buy rice at ₹80 and sell at ₹100
  Profit = ₹20, Margin = 20%

FORMULA:
  Margin % = ((Selling Price - Cost Price) / Selling Price) x 100

A higher margin means you keep more money from each sale. CogniFlow tracks the weighted average margin across all products.

YOUR STORE: Average margin is ${reportData?.metrics?.average_store_margin_pct || 0}%.`;
      } else if (has('revenue', 'sales', 'turnover')) {
        responseText = `📖 EXPLAINING: Revenue / Gross Revenue
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Revenue is the total money collected from all sales BEFORE subtracting costs.

FORMULA:
  Revenue = Sum of (Unit Price x Quantity Sold) for all transactions

It tells you "how much money flowed into the register" — but not how much profit you kept. For profit, you need to subtract costs (inventory cost, overhead, carrying costs, losses).

YOUR STORE: Total gross revenue is ${fmtCurrency(reportData?.metrics?.total_gross_revenue)} from ${fmtNum(reportData?.metrics?.total_units_sold)} units sold.`;
      } else if (has('valuation', 'inventory value')) {
        responseText = `📖 EXPLAINING: Inventory Valuation
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Inventory valuation is the total monetary value of all products currently sitting on your shelves and in your backroom.

FORMULA:
  Valuation = Sum of (Stock Level x Average Price) for each product

Think of it as: "If I could sell everything at current prices, how much cash would I get?"

A very high valuation with slow sales means your cash is FROZEN in unsold goods. The goal is to keep valuation lean — enough stock to meet demand, but not so much that you're paying unnecessary carrying costs.

YOUR STORE: ${fmtCurrency(totalInventoryValuation)} tied up across ${fmtNum(productsList.length)} SKUs.`;
      } else {
        responseText = `📖 BA CHATBOT CONCEPT GUIDE
━━━━━━━━━━━━━━━━━━━━━━━━━

I can explain these store metrics using simple shopkeeper stories:

  1. "Explain stockout leaks" — Why empty shelves drain your profits
  2. "Explain carrying costs" — The hidden rent for excess inventory
  3. "Explain expiry risks" — How relative shelf-life warnings work
  4. "Explain margins" — What profit margin really means
  5. "Explain revenue" — Total sales vs. actual profit
  6. "Explain valuation" — What your inventory is really worth

Just ask: "Explain [topic]" or "What is [topic]?" and I'll break it down!`;
      }
    }

    // =============================================
    // 7. REVENUE / SALES
    // =============================================
    else if (has('revenue', 'sales', 'income', 'turnover', 'money earned', 'how much sold', 'total sales')) {
      const m = reportData?.metrics || {};
      responseText = `💰 REVENUE & SALES OVERVIEW
━━━━━━━━━━━━━━━━━━━━━━━━━━

  Total Gross Revenue:    ${fmtCurrency(m.total_gross_revenue)}
  Total Units Sold:       ${fmtNum(m.total_units_sold)} units
  Average Store Margin:   ${m.average_store_margin_pct || 0}%
  Inventory Valuation:    ${fmtCurrency(totalInventoryValuation)}

FINANCIAL LEAKS EATING INTO PROFIT:
  🔴 Stockout Leak:       ${fmtCurrency(m.total_stockout_revenue_leak)}/week
  🟡 Carrying Cost:       ${fmtCurrency(m.monthly_carrying_holding_cost)}/month
  🔵 Expiry Risk:         ${fmtCurrency(totalExpiryRiskValue)}

TIP: Reducing these 3 leaks is the fastest path to higher net profit. Ask me about any of them for details!`;
    }

    // =============================================
    // 8. STOCKOUT QUERIES
    // =============================================
    else if (has('stockout', 'stock out', 'leak', 'empty shelf', 'empty shelves', 'shortage', 'out of stock', 'oos')) {
      const m = reportData?.metrics || {};
      const stockoutProducts = [...productsList].filter(p => (p.stock_level || 0) <= 15).sort((a, b) => (a.stock_level || 0) - (b.stock_level || 0)).slice(0, 5);
      let productList = '';
      if (stockoutProducts.length > 0) {
        productList = '\n\nTOP AT-RISK PRODUCTS (lowest stock):';
        stockoutProducts.forEach((p, i) => {
          productList += `\n  ${i + 1}. ${p.product_name} (#${p.product_id}) — Stock: ${p.stock_level} units | Daily Sales: ${(p.avg_daily_sales || 0).toFixed(1)}/day`;
        });
      }
      responseText = `📉 STOCKOUT LEAK ANALYSIS
━━━━━━━━━━━━━━━━━━━━━━━

  Critical Stockout Products:   ${fmtNum(m.critical_stockout_count)}
  Estimated Weekly Leak:        ${fmtCurrency(m.total_stockout_revenue_leak)}

WHY THIS MATTERS: When shelves are empty, customers leave and buy elsewhere. We estimate a 7-day restocking delay, so every empty shelf bleeds margin for an entire week.${productList}

ACTION: Order replenishment for these items immediately to plug the revenue leak!`;
    }

    // =============================================
    // 9. CARRYING COST / OVERSTOCK
    // =============================================
    else if (has('carrying', 'holding', 'overstock', 'excess stock', 'excess inventory', 'storage cost', 'warehouse cost')) {
      const holding = reportData?.metrics?.monthly_carrying_holding_cost || 0;
      const overstocked = [...productsList].filter(p => (p.holding_cost || 0) > 0).sort((a, b) => (b.holding_cost || 0) - (a.holding_cost || 0)).slice(0, 5);
      let overstockList = '';
      if (overstocked.length > 0) {
        overstockList = '\n\nTOP OVERSTOCKED PRODUCTS (highest carrying cost):';
        overstocked.forEach((p, i) => {
          overstockList += `\n  ${i + 1}. ${p.product_name} (#${p.product_id}) — Holding Cost: ${fmtCurrency(p.holding_cost)}/mo | Stock: ${p.stock_level} units`;
        });
      }
      responseText = `📦 CARRYING COST ANALYSIS
━━━━━━━━━━━━━━━━━━━━━━━

  Monthly Carrying Cost:        ${fmtCurrency(holding)}/month
  Annualized Penalty Rate:      15% on excess stock value

HOW THIS WORKS: Any product holding more than 30 days of supply is classified as "overstocked." We apply the industry-standard 15% annual FMCG carrying penalty, calculated monthly.${overstockList}

ACTION: Launch bundle promotions or markdown clearances on these items to free up frozen cash and shelf space!`;
    }

    // =============================================
    // 10. EXPIRY / SPOILAGE
    // =============================================
    else if (has('expiry', 'expire', 'expiring', 'spoilage', 'spoil', 'shelf life', 'best before', 'perish')) {
      const topExpiring = [...expiringItems].sort((a, b) => (a.days_remaining || 0) - (b.days_remaining || 0)).slice(0, 5);
      let expiryList = '';
      if (topExpiring.length > 0) {
        expiryList = '\n\nMOST URGENT EXPIRING PRODUCTS:';
        topExpiring.forEach((p, i) => {
          const tag = p.expiry_status === 'CRITICAL' ? '🔴 CRITICAL' : '🟡 WARNING';
          expiryList += `\n  ${i + 1}. ${p.product_name} (#${p.product_id}) — ${p.days_remaining} days left | Stock: ${p.stock_level} units | Risk: ${fmtCurrency(p.stock_level * p.avg_price)} [${tag}]`;
        });
      }
      responseText = `🍎 EXPIRY RISK ANALYSIS
━━━━━━━━━━━━━━━━━━━━━

  Total Expiring Items:         ${expiringItems.length} products
  🔴 Critical (immediate):     ${criticalExpiryItems.length} items
  🟡 Warning (approaching):    ${warningExpiryItems.length} items
  Total Spoilage Exposure:      ${fmtCurrency(totalExpiryRiskValue)}${expiryList}

RECOMMENDED ACTIONS:
  🔴 Critical items → 50% FLAT MARKDOWN for immediate clearance
  🟡 Warning items → 25% DYNAMIC CASHBACK to accelerate sales
  Check the Promotions Center for auto-generated clearance campaigns!`;
    }

    // =============================================
    // 11. CATEGORY BREAKDOWN
    // =============================================
    else if (has('categories', 'category breakdown', 'all categories', 'department', 'segments', 'category performance', 'by category')) {
      const cats = reportData?.category_performance || [];
      let catTable = '';
      if (cats.length > 0) {
        catTable = '\n\nCATEGORY PERFORMANCE TABLE:\n  ──────────────────────────────────────────────────────────';
        cats.forEach(c => {
          catTable += `\n  ${c.category}`;
          catTable += `\n    Revenue: ${fmtCurrency(c.revenue)} | Units: ${fmtNum(c.units_sold)} | Margin: ${c.average_margin_pct}% | Carrying Cost: ${fmtCurrency(c.estCarryingCost)}/mo`;
        });
      } else {
        catTable = '\n\nNo category data available for this timeframe.';
      }
      responseText = `📊 CATEGORY PERFORMANCE OVERVIEW
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Total Categories Tracked: ${cats.length}${catTable}

TIP: Categories with high carrying costs but low margins need attention — consider markdowns or promotions to move that inventory faster.`;
    }

    // =============================================
    // 12. SPECIFIC CATEGORY LOOKUP
    // =============================================
    else if (has('dairy', 'bakery', 'grocery', 'snacks', 'beverages', 'personal care', 'household', 'frozen', 'meat', 'seafood', 'produce', 'fruits', 'vegetables', 'cereal', 'condiments', 'spices', 'cleaning', 'baby', 'pet', 'organic', 'health')) {
      const cats = reportData?.category_performance || [];
      const matchedCat = cats.find(c => inputClean.includes(c.category.toLowerCase()));
      if (matchedCat) {
        const catProducts = productsList.filter(p => p.category && p.category.toLowerCase() === matchedCat.category.toLowerCase());
        const topInCat = [...catProducts].sort((a, b) => (b.total_units_sold || 0) - (a.total_units_sold || 0)).slice(0, 3);
        let topList = '';
        if (topInCat.length > 0) {
          topList = `\n\nTOP SELLERS IN ${matchedCat.category.toUpperCase()}:`;
          topInCat.forEach((p, i) => {
            topList += `\n  ${i + 1}. ${p.product_name} — ${fmtNum(p.total_units_sold)} units sold | Revenue: ${fmtCurrency(p.total_revenue)}`;
          });
        }
        responseText = `🏷️ CATEGORY DEEP DIVE: ${matchedCat.category.toUpperCase()}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  Revenue Generated:     ${fmtCurrency(matchedCat.revenue)}
  Units Sold:            ${fmtNum(matchedCat.units_sold)}
  Average Margin:        ${matchedCat.average_margin_pct}%
  Carrying Cost:         ${fmtCurrency(matchedCat.estCarryingCost)}/mo
  Products in Category:  ${catProducts.length}${topList}`;
      } else {
        responseText = `🔍 I couldn't find a category matching your query in the current report data. Available categories are:\n\n${cats.map(c => `  - ${c.category}`).join('\n')}\n\nTry asking about one of these specifically!`;
      }
    }

    // =============================================
    // 13. TOP SELLERS
    // =============================================
    else if (has('top seller', 'best sell', 'top product', 'most sold', 'popular product', 'highest sell', 'top 5', 'top 10', 'bestseller', 'best-sell')) {
      const topProducts = [...productsList].sort((a, b) => (b.total_units_sold || 0) - (a.total_units_sold || 0)).slice(0, 5);
      let topList = '';
      topProducts.forEach((p, i) => {
        topList += `\n  ${i + 1}. ${p.product_name} (#${p.product_id})`;
        topList += `\n     Units Sold: ${fmtNum(p.total_units_sold)} | Revenue: ${fmtCurrency(p.total_revenue)} | Category: ${p.category || 'N/A'}`;
      });
      responseText = `🏆 TOP 5 BEST-SELLING PRODUCTS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━${topList}

These are your star performers! Ensure they're always in stock to maximize revenue. A stockout on any of these would cause significant margin leak.`;
    }

    // =============================================
    // 14. DEAD STOCK / SLOWEST SELLERS
    // =============================================
    else if (has('dead stock', 'slow', 'least sell', 'worst sell', 'not selling', 'non-moving', 'non moving', 'stagnant')) {
      const deadProducts = [...productsList].sort((a, b) => (a.total_units_sold || 0) - (b.total_units_sold || 0)).slice(0, 5);
      let deadList = '';
      deadProducts.forEach((p, i) => {
        deadList += `\n  ${i + 1}. ${p.product_name} (#${p.product_id})`;
        deadList += `\n     Units Sold: ${fmtNum(p.total_units_sold)} | Stock: ${p.stock_level} units | Holding Cost: ${fmtCurrency(p.holding_cost)}/mo`;
      });
      responseText = `🐌 TOP 5 SLOWEST-MOVING PRODUCTS (Dead Stock Risk)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${deadList}

These products are tying up cash and shelf space. Consider:
  - Bundle deals to move them with popular items
  - Markdown clearance pricing
  - Discontinuing and replacing with faster-selling alternatives`;
    }

    // =============================================
    // 15. INVENTORY VALUATION
    // =============================================
    else if (has('valuation', 'inventory value', 'total stock', 'stock value', 'inventory worth', 'total inventory')) {
      responseText = `💎 INVENTORY VALUATION SUMMARY
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  Total Inventory Valuation:    ${fmtCurrency(totalInventoryValuation)}
  Total Active SKUs:            ${fmtNum(productsList.length)} products
  Avg Value per SKU:            ${fmtCurrency(productsList.length > 0 ? totalInventoryValuation / productsList.length : 0)}

RISK BREAKDOWN:
  🍎 Expiry Risk Exposure:     ${fmtCurrency(totalExpiryRiskValue)} (${totalInventoryValuation > 0 ? ((totalExpiryRiskValue / totalInventoryValuation) * 100).toFixed(1) : 0}% of total)
  📦 Monthly Carrying Cost:    ${fmtCurrency(reportData?.metrics?.monthly_carrying_holding_cost)}
  📉 Weekly Stockout Leak:     ${fmtCurrency(reportData?.metrics?.total_stockout_revenue_leak)}

A lean inventory means less frozen cash and lower carrying costs. Focus on turning stock faster!`;
    }

    // =============================================
    // 16. MARGIN QUERIES
    // =============================================
    else if (has('margin', 'profit margin', 'profitability', 'profit percent')) {
      const cats = reportData?.category_performance || [];
      let marginBreakdown = '';
      if (cats.length > 0) {
        marginBreakdown = '\n\nMARGIN BY CATEGORY:';
        const sorted = [...cats].sort((a, b) => (b.average_margin_pct || 0) - (a.average_margin_pct || 0));
        sorted.forEach(c => {
          const bar = c.average_margin_pct >= 30 ? '🟢' : c.average_margin_pct >= 20 ? '🟡' : '🔴';
          marginBreakdown += `\n  ${bar} ${c.category}: ${c.average_margin_pct}% margin | Revenue: ${fmtCurrency(c.revenue)}`;
        });
      }
      responseText = `💰 PROFIT MARGIN ANALYSIS
━━━━━━━━━━━━━━━━━━━━━━━

  Store-Wide Average Margin:    ${reportData?.metrics?.average_store_margin_pct || 0}%
  Total Revenue Base:           ${fmtCurrency(reportData?.metrics?.total_gross_revenue)}${marginBreakdown}

QUICK GUIDE:
  🟢 30%+ = Healthy margin
  🟡 20-30% = Moderate — watch costs
  🔴 Below 20% = Low — needs pricing review`;
    }

    // =============================================
    // 17. PRODUCT SEARCH
    // =============================================
    else if (has('product', 'search', 'find', 'look up', 'lookup', 'show me', 'details') || /^#?\d{1,6}$/.test(inputClean) || (productsList.length > 0 && productsList.some(p => inputClean.includes(p.product_name?.toLowerCase())))) {
      let foundProduct = null;

      // Try matching by product ID
      const idMatch = inputClean.match(/#?(\d{1,6})/);
      if (idMatch) {
        const searchId = parseInt(idMatch[1]);
        foundProduct = productsList.find(p => p.product_id === searchId);
      }

      // Try matching by product name if no ID match
      if (!foundProduct) {
        const searchTerms = inputClean.replace(/product|search|find|look up|lookup|show me|details|about|for|the/gi, '').trim();
        if (searchTerms.length >= 2) {
          foundProduct = productsList.find(p => p.product_name?.toLowerCase().includes(searchTerms));
        }
      }

      if (foundProduct) {
        const p = foundProduct;
        const expiryTag = p.expiry_status === 'CRITICAL' ? '🔴 CRITICAL' : p.expiry_status === 'WARNING' ? '🟡 WARNING' : '🟢 SAFE';
        const stockTag = (p.stock_level || 0) <= 15 ? '⚠️ LOW STOCK' : '✅ In Stock';
        responseText = `🔍 PRODUCT PROFILE: ${p.product_name}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  Product ID:        #${p.product_id}
  Category:          ${p.category || 'N/A'}
  Avg Price:         ${fmtCurrency(p.avg_price)}

  SALES PERFORMANCE:
  Total Units Sold:  ${fmtNum(p.total_units_sold)}
  Total Revenue:     ${fmtCurrency(p.total_revenue)}
  Avg Daily Sales:   ${(p.avg_daily_sales || 0).toFixed(1)} units/day

  INVENTORY STATUS:
  Stock Level:       ${p.stock_level} units [${stockTag}]
  Holding Cost:      ${fmtCurrency(p.holding_cost)}/mo

  SHELF LIFE:
  Total Shelf Life:  ${p.shelf_life_days || 'N/A'} days
  Days Remaining:    ${p.days_remaining || 'N/A'} days
  Expiry Status:     ${expiryTag}`;
      } else {
        responseText = `🔍 I couldn't find a product matching your query. Try:
  - Searching by product name: "Find Amul Butter"
  - Searching by ID: "#101"
  - Or ask "Top sellers" to see popular products`;
      }
    }

    // =============================================
    // 18. AGENT / SWARM INSIGHTS
    // =============================================
    else if (has('translate', 'findings', 'agents', 'swarm', 'all agents', 'summary', 'overview', 'dashboard', 'store health', 'how is the store', 'how is my store')) {
      const m = reportData?.metrics || {};
      const advisories = reportData?.analyst_advisory || [];
      let advText = '';
      if (advisories.length > 0) {
        advText = '\n\nSWARM ADVISORIES:';
        advisories.forEach((adv, i) => {
          advText += `\n  ${i + 1}. ${adv}`;
        });
      }
      responseText = `📊 STORE HEALTH SUMMARY (All Agents Combined)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  REVENUE ENGINE
  Total Revenue:          ${fmtCurrency(m.total_gross_revenue)}
  Units Sold:             ${fmtNum(m.total_units_sold)}
  Avg Margin:             ${m.average_store_margin_pct || 0}%

  ACTIVE FINANCIAL LEAKS
  📉 Stockout Leak:       ${fmtCurrency(m.total_stockout_revenue_leak)}/week (${fmtNum(m.critical_stockout_count)} SKUs)
  📦 Carrying Cost:       ${fmtCurrency(m.monthly_carrying_holding_cost)}/month
  🍎 Expiry Exposure:     ${fmtCurrency(totalExpiryRiskValue)} (${expiringItems.length} items)

  INVENTORY SNAPSHOT
  Total Valuation:        ${fmtCurrency(totalInventoryValuation)}
  Active SKUs:            ${fmtNum(productsList.length)}${advText}

Auto-generated clearance campaigns are active in the Promotions Center!`;
    }

    // =============================================
    // 19. CATEGORY (simple word match)
    // =============================================
    else if (has('category')) {
      const cats = reportData?.category_performance || [];
      let catTable = '';
      if (cats.length > 0) {
        cats.forEach(c => {
          catTable += `\n  ${c.category}: Revenue ${fmtCurrency(c.revenue)} | Margin ${c.average_margin_pct}% | Carrying ${fmtCurrency(c.estCarryingCost)}/mo`;
        });
      }
      responseText = `📊 CATEGORY QUICK VIEW
━━━━━━━━━━━━━━━━━━━━${catTable || '\n  No category data available.'}

Ask about a specific category (e.g. "dairy" or "bakery") for a deep dive!`;
    }

    // =============================================
    // FALLBACK
    // =============================================
    else {
      responseText = `🤔 I'm not sure I understood that. Here are things I can help with:

  📊  "Revenue" or "Sales" — Financial performance
  📉  "Stockout" or "Leaks" — Empty shelf analysis
  📦  "Carrying costs" — Overstock penalties
  🍎  "Expiry" or "Spoilage" — Shelf-life risks
  🏷️  "Categories" — Category breakdown
  🏆  "Top sellers" — Best-selling products
  🐌  "Dead stock" — Slowest movers
  💎  "Inventory valuation" — Total stock value
  💰  "Margins" — Profit analysis
  🔍  "Search [product name]" — Find a product
  📖  "Explain [topic]" — Learn a concept
  📊  "Store health" — Full summary

Try one of these, or tap a quick action button above!`;
    }

    triggerAssistantResponse(responseText);
  };

  const handleShortcutClick = (text, userQuery) => {
    setAssistantMessages(prev => [
      ...prev,
      {
        sender: 'user',
        text: text,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]);
    
    let responseText = "";
    if (userQuery === 'all') {
      const m = reportData?.metrics || {};
      const advisories = reportData?.analyst_advisory || [];
      let advText = '';
      if (advisories.length > 0) {
        advText = '\n\nSWARM STRATEGIC ADVISORIES:';
        advisories.forEach((adv, i) => {
          advText += `\n  ${i + 1}. ${adv}`;
        });
      }
      const cats = reportData?.category_performance || [];
      let catSummary = '';
      if (cats.length > 0) {
        const topCat = [...cats].sort((a, b) => b.revenue - a.revenue)[0];
        const worstCat = [...cats].sort((a, b) => a.revenue - b.revenue)[0];
        catSummary = `\n\nCATEGORY HIGHLIGHTS:
  🥇 Top Earner: ${topCat.category} — ${fmtCurrency(topCat.revenue)} revenue, ${topCat.average_margin_pct}% margin
  🔻 Lowest Earner: ${worstCat.category} — ${fmtCurrency(worstCat.revenue)} revenue, ${worstCat.average_margin_pct}% margin`;
      }
      responseText = `📊 COMPREHENSIVE STORE HEALTH REPORT
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

All swarm agents have been queried. Here is the consolidated financial picture:

  REVENUE ENGINE
  Total Gross Revenue:     ${fmtCurrency(m.total_gross_revenue)}
  Total Units Sold:        ${fmtNum(m.total_units_sold)} units
  Average Store Margin:    ${m.average_store_margin_pct || 0}%
  Inventory Valuation:     ${fmtCurrency(totalInventoryValuation)}

  ACTIVE FINANCIAL LEAKS
  ──────────────────────
  📉 Stockout Margin Leak:    ${fmtCurrency(m.total_stockout_revenue_leak)}/week
     → ${fmtNum(m.critical_stockout_count)} critical products with empty shelves
  📦 Carrying Cost Penalty:   ${fmtCurrency(m.monthly_carrying_holding_cost)}/month
     → 15% annual penalty on excess inventory
  🍎 Expiry Spoilage Risk:    ${fmtCurrency(totalExpiryRiskValue)}
     → ${expiringItems.length} products (${criticalExpiryItems.length} critical, ${warningExpiryItems.length} warning)${catSummary}${advText}

Auto-generated clearance deals (25% cashback / 50% markdown) are now active in your Promotions Center!`;
    } else if (userQuery === 'stockout') {
      const m = reportData?.metrics || {};
      const stockoutProducts = [...productsList].filter(p => (p.stock_level || 0) <= 15).sort((a, b) => (a.stock_level || 0) - (b.stock_level || 0)).slice(0, 7);
      let productList = '';
      if (stockoutProducts.length > 0) {
        productList = '\n\nAT-RISK PRODUCT LIST (lowest stock first):';
        stockoutProducts.forEach((p, i) => {
          const daysOfStock = p.avg_daily_sales > 0 ? Math.floor(p.stock_level / p.avg_daily_sales) : 'N/A';
          productList += `\n  ${i + 1}. ${p.product_name} (#${p.product_id})`;
          productList += `\n     Stock: ${p.stock_level} units | Daily Sales: ${(p.avg_daily_sales || 0).toFixed(1)}/day | Days of stock left: ${daysOfStock}`;
        });
      }
      responseText = `📉 STOCKOUT REVENUE LEAK — DETAILED ANALYSIS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

WHY THIS MATTERS:
When a product goes out of stock, every customer who wants it walks away empty-handed. With an average 7-day distributor restocking delay, that's a full week of lost profit per item.

  CURRENT STATUS
  ──────────────
  Critical Out-of-Stock SKUs:   ${fmtNum(m.critical_stockout_count)}
  Estimated Weekly Margin Leak: ${fmtCurrency(m.total_stockout_revenue_leak)}

HOW WE CALCULATE:
  Leak = Avg Daily Sales x Profit Margin x 7 days
  (For each product below safe stock threshold)${productList}

IMMEDIATE ACTIONS:
  1. Place emergency reorder for critical items
  2. Set up auto-reorder alerts at minimum stock thresholds
  3. Prioritize high-revenue items for fastest restocking`;
    } else if (userQuery === 'overstock') {
      const holding = reportData?.metrics?.monthly_carrying_holding_cost || 0;
      const overstocked = [...productsList].filter(p => (p.holding_cost || 0) > 0).sort((a, b) => (b.holding_cost || 0) - (a.holding_cost || 0)).slice(0, 7);
      const totalOverstockValue = overstocked.reduce((acc, p) => acc + (p.stock_level * (p.avg_price || 0)), 0);
      let overstockList = '';
      if (overstocked.length > 0) {
        overstockList = '\n\nTOP OVERSTOCKED PRODUCTS:';
        overstocked.forEach((p, i) => {
          overstockList += `\n  ${i + 1}. ${p.product_name} (#${p.product_id})`;
          overstockList += `\n     Stock: ${p.stock_level} units | Holding Cost: ${fmtCurrency(p.holding_cost)}/mo | Value Frozen: ${fmtCurrency(p.stock_level * (p.avg_price || 0))}`;
        });
      }
      responseText = `📦 CARRYING COST PENALTY — DETAILED ANALYSIS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

WHY THIS MATTERS:
Every box sitting unsold in your backroom is "frozen cash" — money you could reinvest in fast-selling items. Plus you pay for storage space, electricity, and the risk of damage.

  CURRENT STATUS
  ──────────────
  Monthly Carrying Cost:         ${fmtCurrency(holding)}
  Annualized Rate:               15% of excess stock value
  Overstocked Products:          ${overstocked.length} items
  Cash Frozen in Overstock:      ${fmtCurrency(totalOverstockValue)}

CALCULATION METHOD:
  Monthly Penalty = (Stock Value exceeding 30-day supply) x 15% / 12${overstockList}

RECOMMENDED ACTIONS:
  1. Launch bundle promotions (pair slow movers with bestsellers)
  2. Apply markdown clearance (10-25%) on excess inventory
  3. Review reorder quantities — order less, more frequently
  4. Consider returning excess stock to suppliers if possible`;
    } else if (userQuery === 'expiry') {
      const topExpiring = [...expiringItems].sort((a, b) => (a.days_remaining || 0) - (b.days_remaining || 0)).slice(0, 7);
      let expiryList = '';
      if (topExpiring.length > 0) {
        expiryList = '\n\nMOST URGENT PRODUCTS (soonest expiry first):';
        topExpiring.forEach((p, i) => {
          const tag = p.expiry_status === 'CRITICAL' ? '🔴' : '🟡';
          const action = p.expiry_status === 'CRITICAL' ? '50% MARKDOWN' : '25% CASHBACK';
          expiryList += `\n  ${tag} ${i + 1}. ${p.product_name} (#${p.product_id})`;
          expiryList += `\n     Days Left: ${p.days_remaining} | Stock: ${p.stock_level} units | Exposure: ${fmtCurrency(p.stock_level * p.avg_price)} | Action: ${action}`;
        });
      }
      responseText = `🍎 EXPIRY SPOILAGE RISK — DETAILED ANALYSIS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

WHY THIS MATTERS:
Products that expire before being sold are a 100% loss — you lose the entire cost of those items, not just the profit margin. Early detection and clearance action is critical.

  CURRENT STATUS
  ──────────────
  Total At-Risk Items:         ${expiringItems.length} products
  🔴 CRITICAL (immediate):    ${criticalExpiryItems.length} items — need 50% flat markdown NOW
  🟡 WARNING (approaching):   ${warningExpiryItems.length} items — apply 25% cashback clearance
  Total Capital at Risk:       ${fmtCurrency(totalExpiryRiskValue)}
  % of Total Inventory:        ${totalInventoryValuation > 0 ? ((totalExpiryRiskValue / totalInventoryValuation) * 100).toFixed(1) : 0}%

HOW RELATIVE EXPIRY WORKS:
  Short shelf life (milk, yogurt) → Critical if < 10% life remaining
  Long shelf life (canned, dry goods) → Critical if < 10% life remaining
  This prevents false alarms for naturally short-lived products.${expiryList}

CLEARANCE CAMPAIGNS:
  Automated promotions have been posted to the Promotions Center.
  🔴 Critical → 50% flat clearance markdown
  🟡 Warning → 25% dynamic cashback offer`;
    }

    triggerAssistantResponse(responseText);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2.5rem', paddingBottom: '4rem' }} className="fade-in">
      {/* Header section with Report Generator controls */}
      <section className="glass-panel" style={{
        padding: '2.5rem',
        borderRadius: '2rem',
        border: '1px solid rgba(99, 102, 241, 0.15)',
        background: 'rgba(10, 10, 12, 0.6)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '2rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
              <span className="material-symbols-outlined" style={{ color: 'var(--primary)', fontSize: '1.25rem' }}>query_stats</span>
              <span style={{ fontSize: '0.625rem', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.15em', color: 'var(--primary)' }}>
                Manager Operations Swarm
              </span>
            </div>
            <h2 style={{ fontSize: '2rem', fontWeight: 950, color: 'white', margin: 0, letterSpacing: '-0.03em' }}>
              Business Analyst Console
            </h2>
            <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.75rem', fontWeight: 500, marginTop: '0.35rem', margin: 0 }}>
              Reviews multi-agent findings, evaluates financial leaks, and compiles printable manager summaries.
            </p>
          </div>

          {/* Timeframe selector controls */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
              <label style={{ fontSize: '0.625rem', fontWeight: 800, color: 'var(--on-surface-variant)', textTransform: 'uppercase' }}>Select Timeframe</label>
              <select
                value={selectedPeriod}
                onChange={(e) => setSelectedPeriod(e.target.value)}
                style={{
                  background: 'rgba(255, 255, 255, 0.03)',
                  border: '1px solid var(--outline)',
                  borderRadius: '0.75rem',
                  padding: '0.625rem 1.25rem',
                  color: 'white',
                  fontSize: '0.8125rem',
                  outline: 'none',
                  cursor: 'pointer'
                }}
              >
                <option value="30_days" style={{ background: 'var(--surface)' }}>Last 30 Days (1 Month)</option>
                <option value="90_days" style={{ background: 'var(--surface)' }}>Last 90 Days (3 Months)</option>
                <option value="full_2026" style={{ background: 'var(--surface)' }}>Full Year 2026</option>
                <option value="custom_month" style={{ background: 'var(--surface)' }}>Specific Month</option>
              </select>
            </div>

            {selectedPeriod === 'custom_month' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                <label style={{ fontSize: '0.625rem', fontWeight: 800, color: 'var(--on-surface-variant)', textTransform: 'uppercase' }}>Month / Year</label>
                <input
                  type="month"
                  value={customMonth}
                  min="2023-10"
                  max="2026-06"
                  onChange={(e) => setCustomMonth(e.target.value)}
                  style={{
                    background: 'rgba(255, 255, 255, 0.03)',
                    border: '1px solid var(--outline)',
                    borderRadius: '0.75rem',
                    padding: '0.55rem 1rem',
                    color: 'white',
                    fontSize: '0.8125rem',
                    outline: 'none',
                    cursor: 'pointer'
                  }}
                />
              </div>
            )}

            <button
              onClick={handlePrintReport}
              disabled={loadingReport || !reportData}
              style={{
                background: 'linear-gradient(135deg, var(--primary) 0%, #2563eb 100%)',
                color: 'white',
                border: 'none',
                borderRadius: '0.75rem',
                padding: '0.75rem 1.5rem',
                fontSize: '0.75rem',
                fontWeight: 800,
                cursor: 'pointer',
                boxShadow: '0 4px 12px var(--primary-glow)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                alignSelf: 'flex-end',
                transition: 'all 0.2s'
              }}
              onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
              onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
            >
              <span className="material-symbols-outlined" style={{ fontSize: '1.1rem' }}>print</span>
              Print Executive Summary
            </button>
          </div>
        </div>
      </section>

      {/* Financial Leak metrics cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem' }}>
        {/* Card 1: Revenue & Units */}
        <div className="glass-card" style={{ padding: '1.75rem', borderRadius: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <span style={{ fontSize: '0.625rem', fontWeight: 800, color: 'var(--on-surface-variant)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Timeframe Turnover</span>
            <span className="material-symbols-outlined" style={{ color: 'var(--secondary)', fontSize: '1.5rem' }}>currency_rupee</span>
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 950, color: 'white', letterSpacing: '-0.02em', marginBottom: '0.5rem' }}>
            ₹{(reportData?.metrics?.total_gross_revenue || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--on-surface-variant)', fontWeight: 500 }}>
            {reportData?.metrics?.total_units_sold?.toLocaleString()} units sold at <span style={{ color: 'var(--secondary)', fontWeight: 700 }}>{reportData?.metrics?.average_store_margin_pct || 0}%</span> weighted margin.
          </div>
        </div>

        {/* Card: Inventory Valuation */}
        <div className="glass-card" style={{ padding: '1.75rem', borderRadius: '1.5rem', borderLeft: '4px solid var(--tertiary)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <span style={{ fontSize: '0.625rem', fontWeight: 800, color: 'var(--tertiary)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Inventory Valuation</span>
            <span className="material-symbols-outlined" style={{ color: 'var(--tertiary)', fontSize: '1.5rem' }}>account_balance_wallet</span>
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 950, color: 'white', letterSpacing: '-0.02em', marginBottom: '0.5rem' }}>
            ₹{totalInventoryValuation.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--on-surface-variant)', fontWeight: 500 }}>
            Total monetary value of in-hand shelf stock at cost across <span style={{ color: 'var(--tertiary)', fontWeight: 700 }}>{productsList.length} active SKUs</span>.
          </div>
        </div>

        {/* Card 2: Stockout Leak */}
        <div className="glass-card" style={{ padding: '1.75rem', borderRadius: '1.5rem', borderLeft: '4px solid var(--error)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <span style={{ fontSize: '0.625rem', fontWeight: 800, color: 'var(--error)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Stockout Margin Leak</span>
            <span className="material-symbols-outlined" style={{ color: 'var(--error)', fontSize: '1.5rem' }}>error</span>
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 950, color: 'white', letterSpacing: '-0.02em', marginBottom: '0.5rem' }}>
            ₹{(reportData?.metrics?.total_stockout_revenue_leak || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--on-surface-variant)', fontWeight: 500 }}>
            Weekly potential margin lost across <span style={{ color: 'var(--error)', fontWeight: 700 }}>{reportData?.metrics?.critical_stockout_count || 0} critical SKUs</span> due to 7-day restocking delay.
          </div>
        </div>

        {/* Card 3: Overstock holding leak */}
        <div className="glass-card" style={{ padding: '1.75rem', borderRadius: '1.5rem', borderLeft: '4px solid var(--accent)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <span style={{ fontSize: '0.625rem', fontWeight: 800, color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Carrying Cost Penalty</span>
            <span className="material-symbols-outlined" style={{ color: 'var(--accent)', fontSize: '1.5rem' }}>trending_down</span>
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 950, color: 'white', letterSpacing: '-0.02em', marginBottom: '0.5rem' }}>
            ₹{(reportData?.metrics?.monthly_carrying_holding_cost || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}<span style={{ fontSize: '1rem', fontWeight: 500 }}>/mo</span>
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--on-surface-variant)', fontWeight: 500 }}>
            Warehouse overhead calculated using standard <span style={{ color: 'var(--accent)', fontWeight: 700 }}>15% per annum FMCG carrying penalty</span>.
          </div>
        </div>

        {/* Card 4: Expiry Spoilage Risk */}
        <div className="glass-card" style={{ padding: '1.75rem', borderRadius: '1.5rem', borderLeft: '4px solid var(--primary)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <span style={{ fontSize: '0.625rem', fontWeight: 800, color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Expiry Spoilage Liabilities</span>
            <span className="material-symbols-outlined" style={{ color: 'var(--primary)', fontSize: '1.5rem' }}>hourglass_empty</span>
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 950, color: 'white', letterSpacing: '-0.02em', marginBottom: '0.5rem' }}>
            ₹{totalExpiryRiskValue.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--on-surface-variant)', fontWeight: 500 }}>
            Capital exposure across <span style={{ color: 'var(--primary)', fontWeight: 700 }}>{expiringItems.length} batches</span> expiring in &lt; 30 days. Action clearance markdowns.
          </div>
        </div>
      </div>

      {/* Main split section: BA conversational box & Category overhead metrics */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '2.5rem', alignItems: 'stretch' }}>
        {/* Left Side: Business Analyst Swarm Conversational Box */}
        <section className="glass-panel" style={{
          padding: '2rem',
          borderRadius: '1.75rem',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          border: '1px solid rgba(255, 255, 255, 0.05)',
          minHeight: '480px'
        }}>
          <div>
            <h3 style={{ fontSize: '1.125rem', fontWeight: 900, marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.75rem', color: 'white' }}>
              <span className="material-symbols-outlined" style={{ color: 'var(--primary)', fontSize: '1.5rem' }}>support_agent</span>
              BA CHATBOT
            </h3>

            {/* Quick Action triggers */}
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
              <button
                onClick={() => handleShortcutClick("Analyze findings across all agents.", "all")}
                style={{
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid rgba(255,255,255,0.05)',
                  color: 'white',
                  borderRadius: '0.5rem',
                  padding: '0.4rem 0.8rem',
                  fontSize: '0.6875rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
                onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.08)'}
                onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.03)'}
              >
                📊 Translate Swarm Insights
              </button>
              <button
                onClick={() => handleShortcutClick("Explain Stockout Revenue Leaks.", "stockout")}
                style={{
                  background: 'rgba(239, 68, 68, 0.05)',
                  border: '1px solid rgba(239, 68, 68, 0.15)',
                  color: 'var(--error)',
                  borderRadius: '0.5rem',
                  padding: '0.4rem 0.8rem',
                  fontSize: '0.6875rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
                onMouseEnter={e => e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)'}
                onMouseLeave={e => e.currentTarget.style.background = 'rgba(239, 68, 68, 0.05)'}
              >
                📉 Restock Leaks (7d delay)
              </button>
              <button
                onClick={() => handleShortcutClick("Detail Overstock Carrying Penalties.", "overstock")}
                style={{
                  background: 'rgba(245, 158, 11, 0.05)',
                  border: '1px solid rgba(245, 158, 11, 0.15)',
                  color: 'var(--accent)',
                  borderRadius: '0.5rem',
                  padding: '0.4rem 0.8rem',
                  fontSize: '0.6875rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
                onMouseEnter={e => e.currentTarget.style.background = 'rgba(245, 158, 11, 0.1)'}
                onMouseLeave={e => e.currentTarget.style.background = 'rgba(245, 158, 11, 0.05)'}
              >
                📦 15% Carrying Penalties
              </button>
              <button
                onClick={() => handleShortcutClick("Summarize Shelf-Life Expiry Spoilage Risks.", "expiry")}
                style={{
                  background: 'rgba(59, 130, 246, 0.05)',
                  border: '1px solid rgba(59, 130, 246, 0.15)',
                  color: 'var(--primary)',
                  borderRadius: '0.5rem',
                  padding: '0.4rem 0.8rem',
                  fontSize: '0.6875rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
                onMouseEnter={e => e.currentTarget.style.background = 'rgba(59, 130, 246, 0.1)'}
                onMouseLeave={e => e.currentTarget.style.background = 'rgba(59, 130, 246, 0.05)'}
              >
                🍎 Expiry Clearance Actions
              </button>
            </div>

            {/* Chat message display */}
            <div style={{
              background: 'rgba(0,0,0,0.2)',
              border: '1px solid var(--outline)',
              borderRadius: '1rem',
              padding: '1.25rem',
              height: '300px',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem',
              marginBottom: '1.25rem'
            }}>
              {assistantMessages.map((msg, index) => (
                <div key={index} style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignSelf: msg.sender === 'user' ? 'flex-end' : 'flex-start',
                  maxWidth: '85%'
                }}>
                  <div style={{
                    background: msg.sender === 'user' ? 'rgba(59, 130, 246, 0.15)' : 'rgba(255, 255, 255, 0.03)',
                    border: msg.sender === 'user' ? '1px solid var(--primary)' : '1px solid var(--outline)',
                    padding: '0.85rem 1.15rem',
                    borderRadius: msg.sender === 'user' ? '1rem 1rem 0 1rem' : '0 1rem 1rem 1rem',
                    color: '#e2e8f0',
                    fontSize: '0.875rem',
                    lineHeight: 1.5,
                    whiteSpace: 'pre-line'
                  }}>
                    {msg.text}
                  </div>
                  <span style={{ fontSize: '0.625rem', color: 'var(--on-surface-variant)', marginTop: '0.25rem', alignSelf: msg.sender === 'user' ? 'flex-end' : 'flex-start' }}>
                    {msg.timestamp}
                  </span>
                </div>
              ))}
              {isTyping && (
                <div style={{
                  background: 'rgba(255, 255, 255, 0.03)',
                  border: '1px solid var(--outline)',
                  padding: '0.85rem 1.15rem',
                  borderRadius: '0 1rem 1rem 1rem',
                  color: 'var(--on-surface-variant)',
                  fontSize: '0.8125rem',
                  alignSelf: 'flex-start',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem'
                }}>
                  BA CHATBOT is evaluating database parameters
                  <span style={{ animation: 'bounce 1s infinite 0.1s' }}>.</span>
                  <span style={{ animation: 'bounce 1s infinite 0.2s' }}>.</span>
                  <span style={{ animation: 'bounce 1s infinite 0.3s' }}>.</span>
                  <style>{`
                    @keyframes bounce {
                      0%, 100% { transform: translateY(0); }
                      50% { transform: translateY(-3px); }
                    }
                  `}</style>
                </div>
              )}
            </div>
          </div>

          {/* Interactive Chat Form */}
          <form onSubmit={handleSendMessage} style={{ display: 'flex', gap: '0.75rem' }}>
            <input
              type="text"
              placeholder="Ask the Business Analyst about leaks, carrying costs, or expiry clearances..."
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              style={{
                flex: 1,
                background: 'rgba(255, 255, 255, 0.03)',
                border: '1px solid var(--outline)',
                borderRadius: '0.75rem',
                padding: '0.75rem 1.25rem',
                color: 'white',
                fontSize: '0.875rem',
                outline: 'none',
                transition: 'border 0.2s'
              }}
              onFocus={(e) => e.target.style.borderColor = 'var(--primary)'}
              onBlur={(e) => e.target.style.borderColor = 'var(--outline)'}
            />
            <button
              type="submit"
              style={{
                background: 'var(--primary-glow)',
                border: '1px solid rgba(59, 130, 246, 0.2)',
                color: 'var(--primary)',
                padding: '0.75rem 1.25rem',
                borderRadius: '0.75rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.2s'
              }}
              onMouseEnter={e => {
                e.currentTarget.style.background = 'var(--primary)';
                e.currentTarget.style.color = 'white';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.background = 'var(--primary-glow)';
                e.currentTarget.style.color = 'var(--primary)';
              }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: '1.25rem' }}>send</span>
            </button>
          </form>
        </section>

        {/* Right Side: Category performance table with carrying cost penalties */}
        <section className="glass-panel" style={{
          padding: '2rem',
          borderRadius: '1.75rem',
          border: '1px solid rgba(255, 255, 255, 0.05)',
          display: 'flex',
          flexDirection: 'column',
          gap: '1.5rem'
        }}>
          <div>
            <h3 style={{ fontSize: '1.125rem', fontWeight: 900, display: 'flex', alignItems: 'center', gap: '0.75rem', color: 'white', margin: 0 }}>
              <span className="material-symbols-outlined" style={{ color: 'var(--secondary)', fontSize: '1.5rem' }}>category</span>
              Category Health & Overheads
            </h3>
            <span style={{ fontSize: '0.6875rem', color: 'var(--on-surface-variant)' }}>Timeframe Performance Breakdown</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', overflowY: 'auto', flex: 1, maxHeight: '350px', paddingRight: '0.25rem' }}>
            {loadingReport ? (
              <div style={{ color: 'var(--on-surface-variant)', fontSize: '0.75rem', padding: '2rem', textAlign: 'center' }}>Compiling category records...</div>
            ) : reportData?.category_performance?.length === 0 ? (
              <div style={{ color: 'var(--on-surface-variant)', fontSize: '0.75rem', padding: '2rem', textAlign: 'center' }}>No category transactions recorded.</div>
            ) : (
              reportData?.category_performance?.map((c, index) => (
                <div key={index} style={{
                  background: 'rgba(255, 255, 255, 0.01)',
                  border: '1px solid var(--outline)',
                  borderRadius: '1rem',
                  padding: '1.25rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.75rem'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.875rem', fontWeight: 800, color: 'white' }}>{c.category}</span>
                    <span style={{ fontSize: '0.6875rem', fontWeight: 700, color: 'var(--secondary)', background: 'var(--secondary-glow)', padding: '0.15rem 0.4rem', borderRadius: '4px' }}>
                      {c.average_margin_pct}% Margin
                    </span>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--on-surface-variant)' }}>
                    <span>Revenue: ₹{c.revenue.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</span>
                    <span>Units: {c.units_sold.toLocaleString()}</span>
                  </div>

                  <div style={{
                    borderTop: '1px dashed rgba(255, 255, 255, 0.03)',
                    paddingTop: '0.5rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: '0.75rem'
                  }}>
                    <span>Carrying Overhead:</span>
                    <span style={{
                      color: c.estCarryingCost > 0 ? 'var(--accent)' : 'var(--on-surface-variant)',
                      fontWeight: c.estCarryingCost > 0 ? 800 : 500
                    }}>
                      ₹{c.estCarryingCost.toFixed(2)}/mo
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Shelf Life Expiry Spoilage Risk Logger */}
      <section className="glass-panel" style={{
        padding: '2.5rem',
        borderRadius: '2rem',
        border: '1px solid rgba(255, 255, 255, 0.05)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1.5rem', marginBottom: '2rem' }}>
          <div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 950, color: 'white', margin: 0, letterSpacing: '-0.02em' }}>
              Inventory Expiry Risk & Markdown Optimizer
            </h3>
            <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.75rem', fontWeight: 500, marginTop: '0.35rem', margin: 0 }}>
              Checks remaining shelf life days on batches and recommends dynamic clearance deals.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '1rem', fontSize: '0.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--error)' }}></div>
              <span>Critical Risk (&lt;15 days): <strong>{criticalExpiryItems.length} batches</strong></span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--accent)' }}></div>
              <span>Warning Risk (15-30 days): <strong>{warningExpiryItems.length} batches</strong></span>
            </div>
          </div>
        </div>

        {/* Expiring batch table */}
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8125rem', textAlign: 'left', minWidth: '800px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--outline-variant)', color: 'var(--on-surface-variant)', fontWeight: 800 }}>
                <th style={{ padding: '0.75rem 1rem' }}>SKU</th>
                <th style={{ padding: '0.75rem 1rem' }}>Product Name</th>
                <th style={{ padding: '0.75rem 1rem' }}>Remaining Batch Days</th>
                <th style={{ padding: '0.75rem 1rem' }}>Stock Quantity</th>
                <th style={{ padding: '0.75rem 1rem' }}>Spoilage Liability</th>
                <th style={{ padding: '0.75rem 1rem' }}>Swarm Promotion Recommendation</th>
              </tr>
            </thead>
            <tbody>
              {loadingProducts ? (
                <tr>
                  <td colSpan="6" style={{ padding: '2rem', textAlign: 'center', color: 'var(--on-surface-variant)' }}>Loading shelf parameters...</td>
                </tr>
              ) : expiringItems.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ padding: '2rem', textAlign: 'center', color: 'var(--secondary)', fontWeight: 700 }}>🟢 No batches expiring in the next 30 days. Safety window is nominal.</td>
                </tr>
              ) : (
                expiringItems.slice(0, 10).map((item, i) => {
                  const isCritical = item.expiry_status === 'CRITICAL';
                  const targetBg = isCritical ? 'rgba(239, 68, 68, 0.15)' : 'rgba(245, 158, 11, 0.15)';
                  const targetText = isCritical ? 'var(--error)' : 'var(--accent)';
                  const targetLabel = isCritical ? 'CRITICAL EXPIRY' : 'EXPIRY WARNING';
                  // Calculate discount dynamically based on days remaining
                  const baseDiscount = Math.min(80, Math.max(15, 45 - (item.days_remaining || 0)));
                  const recommendation = isCritical 
                    ? `Apply ${baseDiscount + 15}% Flat clearance markdown`
                    : `Apply ${baseDiscount}% Dynamic cashback deal`;
                  
                  return (
                    <tr key={i} style={{ borderBottom: '1px solid rgba(255,255,255,0.02)', color: '#f8fafc' }}>
                      <td style={{ padding: '1rem', fontWeight: 800, color: 'var(--primary)' }}>#{item.product_id}</td>
                      <td style={{ padding: '1rem', fontWeight: 600 }}>{item.product_name}</td>
                      <td style={{ padding: '1rem' }}>
                        <span style={{ fontSize: '0.625rem', fontWeight: 900, background: targetBg, color: targetText, padding: '0.25rem 0.5rem', borderRadius: '4px' }}>
                          {item.days_remaining} Days ({targetLabel})
                        </span>
                      </td>
                      <td style={{ padding: '1rem', color: '#e2e8f0' }}>{item.stock_level} units</td>
                      <td style={{ padding: '1rem', color: 'var(--error)', fontWeight: 700 }}>
                        ₹{(item.stock_level * item.avg_price).toFixed(2)}
                      </td>
                      <td style={{ padding: '1rem', color: 'var(--on-surface-variant)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                          <span className="material-symbols-outlined" style={{ fontSize: '1rem', color: 'var(--secondary)' }}>verified_user</span>
                          {recommendation}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

export default BusinessAnalyst;
