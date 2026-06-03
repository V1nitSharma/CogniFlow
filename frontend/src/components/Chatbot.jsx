import React, { useState, useEffect, useRef } from 'react';

const Chatbot = ({ isOpen, onClose, globalReport, selectedProductData, products = [] }) => {
  const [messages, setMessages] = useState([
    {
      sender: 'ai',
      text: "👋 Hi there! I'm your **CogniFlow Retail Co-Pilot**.\n\nI monitor your store's database in real time to help you keep shelves stocked, cut down on wasted products, and protect your profits.\n\nAsk me anything in plain retail terms! (For example: *\"What are my worst stockouts?\"*, *\"Explain STI like I'm 5\"*, or *\"Are we losing money on shelves?\"*).",
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [lastTopic, setLastTopic] = useState('metrics');
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  if (!isOpen) return null; // Conversational response handler in extremely friendly, dynamic "Retail English"
  const getAIResponse = (query) => {
    const q = query.toLowerCase();
    const metrics = globalReport?.metrics || {};
    const categories = globalReport?.category_performance || [];
    const activeSKU = selectedProductData?.product_name || "None";
    const activeSKUId = selectedProductData?.product_id || "";
    const activeSKUPrice = selectedProductData?.unit_price || 0;
    const activeSKUStock = selectedProductData?.insights?.analyst?.stock_level || 0;
    const activeSKUDecision = selectedProductData?.insights?.inventory?.decision || "HOLD";

    // --- Greetings Small Talk ---
    const greetings = ["hi", "hello", "hey", "greetings", "good morning", "good afternoon", "good evening", "yo", "sup"];
    const isGreeting = greetings.some(greet => q === greet || q.startsWith(greet + " ") || q.endsWith(" " + greet));
    if (isGreeting) {
      return `👋 **Hello! Welcome to CogniFlow!**\n\n` +
             `I'm your **CogniFlow Retail Co-Pilot**, here to help you monitor store-wide metrics, optimize pricing, and manage inventory in real time.\n\n` +
             `Here's what you can ask me to do:\n` +
             `*   *\"Show critical stockouts\"* (Inventory replenishment alerts)\n` +
             `*   *\"Which products are overstocked?\"* (Capital lock-up audits)\n` +
             `*   *\"What is the margin of Bakery?\"* (Category dynamic metrics)\n` +
             `*   *\"How is Pepsi performing?\"* (Product-specific SKU analytics)\n\n` +
             `If you are new here and need help navigating the system or logging in, just ask: *\"How do I access the system?\"*`;
    }

    // --- System Access / Login Insights Intent ---
    const isAccessQuery = q.includes('login') || q.includes('sign in') || q.includes('access') || 
                          q.includes('credential') || q.includes('email') || q.includes('password') || 
                          q.includes('account') || q.includes('captainachit');
    
    if (isAccessQuery) {
      return `🔐 **CogniFlow System Access & Authentication Portal Guidelines:**\n\n` +
             `To access the full suite of agent swarms, demand predictors, neural networks, and operations dashboards, you can authenticate on the **Login Page** through these paths:\n\n` +
             `1.  **Google SSO (OAuth Client)**: Connect directly using your standard Gmail or Google account via the Google sign-in button.\n` +
             `2.  **Custom Access Form (Resilient Form)**: Input your **Full Name** and **Gmail/Email Address** in the custom fields and click *\"Access Agentic Suite\"* to register and securely initialize a user profile in our system database.\n` +
             `3.  **Sandbox Demo Accounts (One-Click Bypass)**: If you are running in a presentation, sandbox, or test environment, you can bypass manual entries by clicking the designated buttons at the bottom of the card:\n` +
             `    *   **Store Manager Role**: Authenticate as **Captain Achit** (\`captainachit@gmail.com\`).\n` +
             `    *   **Lead Retail Analyst Role**: Authenticate as **Lead Retail Analyst** (\`analyst.swarm@gmail.com\`).\n\n` +
             `*System Note:* All logins automatically sync with our local PostgreSQL database to persist your profile and display custom dashboard analytics tailored to your user role!`;
    }

    // --- Dynamic Search Engine ---
    // 1. Identify if a specific product (SKU) is mentioned by ID or by Name
    let targetProduct = null;
    
    // Check for exact numerical ID match (4-6 digits)
    const idMatch = q.match(/\b\d{4,6}\b/);
    if (idMatch) {
      const matchedId = parseInt(idMatch[0]);
      targetProduct = products.find(p => p.product_id === matchedId);
    }
    
    // If no ID match, search for exact name mention
    if (!targetProduct && products.length > 0) {
      // Sort products by name length descending so we match longer names first
      const sortedProds = [...products].sort((a, b) => b.product_name.length - a.product_name.length);
      for (const p of sortedProds) {
        if (p.product_name && q.includes(p.product_name.toLowerCase())) {
          targetProduct = p;
          break;
        }
      }
    }
    
    // If still no match, search for fuzzy token match
    if (!targetProduct && products.length > 0) {
      const stopWords = new Set(["do", "we", "have", "a", "the", "for", "is", "in", "show", "search", "find", "get", "product", "sku", "what", "is", "the", "of", "about"]);
      const queryTokens = q.split(/\s+/).map(t => t.replace(/[^a-z0-9]/g, '')).filter(t => t.length > 2 && !stopWords.has(t));
      if (queryTokens.length > 0) {
        targetProduct = products.find(p => queryTokens.every(tok => p.product_name.toLowerCase().includes(tok)));
      }
    }

    // 2. Identify if a specific category is mentioned
    let targetCategory = null;
    if (categories.length > 0) {
      for (const cat of categories) {
        if (q.includes(cat.category.toLowerCase())) {
          targetCategory = cat;
          break;
        }
      }
    }

    // --- Helper calculations ---
    // Total store-wide metrics computed dynamically from products
    const totalStoreStock = products.reduce((acc, p) => acc + (p.stock_level || 0), 0);
    const totalStoreSold = products.reduce((acc, p) => acc + (p.total_units_sold || 0), 0);
    const totalStoreDailySales = products.reduce((acc, p) => acc + (p.avg_daily_sales || 0), 0);
    
    // Weighted Store STI (Stock Turnover Index) = Total Units Sold / Total Current Stock
    const storeSTI = totalStoreStock > 0 ? (totalStoreSold / totalStoreStock).toFixed(2) : "0";
    
    // Store Coverage Days = Total Current Stock / Total Avg Daily Sales
    const storeCoverage = totalStoreDailySales > 0 ? (totalStoreStock / totalStoreDailySales).toFixed(1) : "0";

    // 3. INTENT ROUTING
    
    // --- INTENT A: PRODUCT-SPECIFIC QUESTIONS ---
    if (targetProduct) {
      setLastTopic('active_sku');
      const p = targetProduct;
      const catData = categories.find(c => c.category.toLowerCase() === p.category.toLowerCase());
      const margin = catData ? catData.average_margin_pct : 0;
      const verdict = p.stock_level <= 15 ? "⚠️ REORDER" : p.stock_level > 100 ? "💸 LIQUIDATE" : "🟢 HOLD STOCK";
      const coverage = p.avg_daily_sales > 0 ? (p.stock_level / p.avg_daily_sales).toFixed(1) : "0.0";
      const prodSTI = p.stock_level > 0 ? (p.total_units_sold / p.stock_level).toFixed(2) : "Infinite (Shelf Empty)";

      // Product Revenue/Sales intent
      if (q.includes('revenue') || q.includes('sales') || q.includes('money') || q.includes('income') || q.includes('profit') || q.includes('margin')) {
        return `📈 **Financial Analysis for ${p.product_name}** (SKU #${p.product_id})\n\n` +
               `*   **Total Revenue Generated:** ₹${p.total_revenue.toLocaleString()}\n` +
               `*   **Total Units Sold:** ${p.total_units_sold.toLocaleString()} units\n` +
               `*   **Unit Selling Price:** ₹${p.avg_price.toFixed(2)}\n` +
               `*   **Category Profit Margin:** ${margin}%\n` +
               `*   **Stock Turnover Index (STI):** ${prodSTI}\n\n` +
               `*Advisory:* This SKU contributes significantly to your category revenue. Margins are healthy and well-aligned with the catalog benchmark.`;
      }
      
      // Product Stock/Coverage/Reorder intent
      if (q.includes('stock') || q.includes('inventory') || q.includes('coverage') || q.includes('days') || q.includes('reorder') || q.includes('run out') || q.includes('empty')) {
        return `📦 **Inventory Diagnostics for ${p.product_name}** (SKU #${p.product_id})\n\n` +
               `*   **Current Stock Level:** **${p.stock_level} units**\n` +
               `*   **Replenishment Verdict:** **${verdict}**\n` +
               `*   **Sales Velocity:** ${p.avg_daily_sales} units/day\n` +
               `*   **Shelf Coverage:** **${coverage} days** of supply remaining\n\n` +
               `*Logistical Action Plan:* ${
                 p.stock_level <= 15 
                   ? `Dangerously low! Place an immediate restock order of **${Math.ceil(p.avg_daily_sales * 30)} units** to achieve a stable 30-day buffer.` 
                   : p.stock_level > 100 
                     ? `Excess stock holding! We suggest a **25% Markdown or Bundle Promotion** to clear this shelf and release ₹${(p.stock_level * p.avg_price).toLocaleString()} in frozen capital.` 
                     : "Stock levels are currently within the highly optimal nominal safety range."
               }`;
      }

      // Default Product query - Full profile
      return `🍎 **Product Intelligence Profile: ${p.product_name}** (SKU #${p.product_id})\n\n` +
             `*   **Category:** ${p.category}\n` +
             `*   **Current Stock:** **${p.stock_level} units**\n` +
             `*   **Sales Velocity:** ${p.avg_daily_sales} units/day\n` +
             `*   **Shelf Coverage:** **${coverage} days** of supply\n` +
             `*   **System Consensus Verdict:** **${verdict}**\n` +
             `*   **Stock Turnover Index (STI):** ${prodSTI}\n` +
             `*   **Category Margin:** ${margin}%\n` +
             `*   **Total Revenue Generated:** ₹${p.total_revenue.toLocaleString()}\n\n` +
             `*Action Advisory:* ${
               p.stock_level <= 15 
                 ? `Low stock! Reorder **${Math.ceil(p.avg_daily_sales * 30)} units** immediately.` 
                 : p.stock_level > 100 
                   ? `Overstock! Launch a promotion to clear ₹${(p.stock_level * p.avg_price).toLocaleString()} in locked capital.` 
                   : "Healthy operational range. Current stock matches demand perfectly."
             }`;
    }

    // --- INTENT B: CATEGORY-SPECIFIC QUESTIONS ---
    if (targetCategory) {
      setLastTopic('metrics');
      const cat = targetCategory;
      const catProducts = products.filter(p => p.category.toLowerCase() === cat.category.toLowerCase());
      const catStock = catProducts.reduce((acc, p) => acc + (p.stock_level || 0), 0);
      const catSTI = catStock > 0 ? (cat.units_sold / catStock).toFixed(2) : "0";
      
      return `📈 **Category Performance: ${cat.category}**\n\n` +
             `*   **Total Category Revenue:** ₹${cat.revenue.toLocaleString()}\n` +
             `*   **Units Sold:** ${cat.units_sold.toLocaleString()} units\n` +
             `*   **Category Profit Rate (Margin):** ${cat.average_margin_pct}%\n` +
             `*   **Active Category Stock:** ${catStock.toLocaleString()} units on shelves\n` +
             `*   **Category Stock Turnover (STI):** ${catSTI}\n` +
             `*   **Category Holding Cost Leak:** ₹${(cat.estCarryingCost || 0.0).toLocaleString()}/month\n\n` +
             `*Strategy:* This category is showing high yield rates. Let me know if you want to optimize shelf space or run markdown clearances on overstocked SKUs here!`;
    }

    // --- INTENT C: TOP-SELLING / highly profitable list ---
    if (q.includes('10 top') || q.includes('top 10') || q.includes('highly profitable') || q.includes('top selling high profitable')) {
      setLastTopic('metrics');
      const sorted = [...products].sort((a, b) => b.total_revenue - a.total_revenue).slice(0, 10);
      if (sorted.length > 0) {
        let response = `🏆 **Top 10 High-Profitable & Top-Selling Items (Ranked by Revenue)**:\n\n`;
        sorted.forEach((item, index) => {
          response += `${index + 1}. **${item.product_name}** (SKU #${item.product_id})\n`;
          response += `   * Category: ${item.category} | Margin: ${categories.find(c => c.category === item.category)?.average_margin_pct || 0}%\n`;
          response += `   * Revenue Contribution: **₹${item.total_revenue.toLocaleString()}** | Sold: ${item.total_units_sold.toLocaleString()} units\n\n`;
        });
        response += `*Strategy:* These products are your key cash-flow drivers. Maintain a high safety buffer (+20%) to prevent any weekend stockout events!`;
        return response;
      }
    }

    // --- INTENT D: DEAD STOCK / SLOWEST-SELLING ---
    if (q.includes('dead stock') || q.includes('slowest') || q.includes('least sold') || q.includes('least selling') || q.includes('worst selling') || q.includes('slow moving') || q.includes('slow selling')) {
      setLastTopic('capital_leak');
      const sorted = [...products].sort((a, b) => a.total_units_sold - b.total_units_sold).slice(0, 5);
      if (sorted.length > 0) {
        let response = `📦 **Slowest-Moving / Dead Stock Items (High Carrying Cost Burden)**:\n\n`;
        sorted.forEach((item, index) => {
          const lockedCash = item.stock_level * item.avg_price;
          response += `${index + 1}. **${item.product_name}** (SKU #${item.product_id})\n`;
          response += `   * Units Sold: **${item.total_units_sold} units** in total history\n`;
          response += `   * Current Stock: ${item.stock_level} units | Locked Cash: **₹${lockedCash.toLocaleString()}**\n\n`;
        });
        response += `*Correction Plan:* These items occupy valuable shelf space and freeze your capital. I suggest launching a **25% Dynamic Cashback markdown or Buy-1-Get-1 bundle** to liquidate this inventory!`;
        return response;
      }
    }

    // --- INTENT E: STOCKOUTS ---
    if (q.includes('stockout') || q.includes('empty') || q.includes('run out') || q.includes('shortage')) {
      setLastTopic('stockout');
      const stockouts = products.filter(p => p.stock_level <= 15).sort((a, b) => a.stock_level - b.stock_level);
      const count = metrics.critical_stockout_count || stockouts.length || 0;
      const leak = metrics.total_stockout_revenue_leak || 0.0;
      
      if (stockouts.length > 0 && (q.includes('list') || q.includes('product') || q.includes('which') || q.includes('what') || q.includes('show'))) {
        let response = `⚠️ **Critical Stockout & Replenishment Audit (${stockouts.length} Items Found)**:\n\n` +
                       `These items have depleted below standard safety buffers, risking lost sales and customer disappointment:\n\n`;
        stockouts.slice(0, 5).forEach((p, index) => {
          response += `${index + 1}. **${p.product_name}** (SKU #${p.product_id})\n` +
                      `   * **Stock Left:** **${p.stock_level} units**\n` +
                      `   * **Daily Sales Speed:** ${p.avg_daily_sales} units/day | Coverage: ${(p.stock_level / (p.avg_daily_sales || 1)).toFixed(1)} days\n` +
                      `   * **Replenishment Target:** Order **${Math.ceil(p.avg_daily_sales * 30)} units** immediately.\n\n`;
        });
        if (stockouts.length > 5) {
          response += `*...and ${stockouts.length - 5} more critical stockouts in the database.*\n\n`;
        }
        response += `*Correction Plan:* Go to the **Manager Console** page and click **"Simulate Shelf Refill"** to trigger restocking!`;
        return response;
      }

      if (count > 0) {
        return `⚠️ **Dangerously Empty Shelves Alert!**\n\n` +
               `We currently have **${count} products** dangerously low or completely empty. \n\n` +
               `If we don't replenish them, we will **lose ₹${leak.toLocaleString(undefined, {maximumFractionDigits: 2})} in potential profit margins this week** because customers will find empty shelves and walk away.\n\n` +
               `*Action Plan:* Head to the **Manager Console** and execute the replenishment simulation to restore safety levels!`;
      }
      return `🟢 **SHELVES FULL:** Awesome! All your key product shelves are fully stocked. No immediate empty-shelf risks detected today.`;
    }

    // --- INTENT F: CAPITAL LEAKS / OVERSTOCKING ---
    if (q.includes('leak') || q.includes('carrying') || q.includes('holding') || q.includes('overstock') || q.includes('dusty') || q.includes('losing money')) {
      setLastTopic('capital_leak');
      const overstocks = products.filter(p => p.stock_level > 100).sort((a, b) => b.stock_level - a.stock_level);
      const leakVal = metrics.monthly_carrying_holding_cost || 0.0;
      
      if (overstocks.length > 0 && (q.includes('list') || q.includes('product') || q.includes('which') || q.includes('what') || q.includes('show'))) {
        let response = `💸 **Locked Capital & Overstocking Audit (${overstocks.length} Items Found)**:\n\n` +
                       `These items hold excessive stock (over 100 units), slow down cash velocity, and drain profits via holding costs:\n\n`;
        overstocks.slice(0, 5).forEach((p, index) => {
          const isPerishable = p.category.toLowerCase() === 'dairy' || p.category.toLowerCase() === 'bakery';
          const markdownPct = isPerishable ? 50 : 25;
          const lockedCash = p.stock_level * p.avg_price;
          response += `${index + 1}. **${p.product_name}** (SKU #${p.product_id})\n` +
                      `   * **Excess Stock:** ${p.stock_level} units on shelves\n` +
                      `   * **Frozen Cash:** **₹${lockedCash.toLocaleString(undefined, {maximumFractionDigits: 2})}**\n` +
                      `   * **Recommended Markdown:** **${markdownPct}% off** ${isPerishable ? 'Freshness Clearance' : 'Dynamic Promotion'} to release capital.\n\n`;
        });
        if (overstocks.length > 5) {
          response += `*...and ${overstocks.length - 5} more overstocked SKUs inside the database.*\n\n`;
        }
        response += `*Strategy:* Launching dynamic promotions on these SKUs will free up frozen capital and optimize store-wide cash flow!`;
        return response;
      }

      if (leakVal > 0) {
        return `💸 **Capital Leak - "Rent on Dusty Stock"**:\n\n` +
               `You currently have **₹${leakVal.toLocaleString(undefined, {maximumFractionDigits: 2})} of capital locked up** in slow-moving stock this month. This is money sitting idle in your backroom that isn't making profit.\n\n` +
               `*Action Plan:* We recommend offering a **25% Cashback or Buy-1-Get-1 bundle** on slow categories to clear the space and get your cash back!\n\n` +
               `*If this feels too complex, reply: "Simplify Capital Leak" and I will explain it with toys!*`;
      }
      return `🟢 **CASH FLOW HEALTHY:** Your stock levels are perfectly balanced. No money is being wasted on dusty, slow-moving inventory.`;
    }

    // --- INTENT G: STOCK TURNOVER INDEX (STI) ---
    if (q.includes('sti') || q.includes('turnover') || q.includes('sales speed') || q.includes('turn over')) {
      setLastTopic('sti');
      return `📊 **Stock Turnover Index (STI) - "Sales-to-Shelf Speed"**:\n\n` +
             `*   **Store-Wide Average STI:** **${storeSTI}** (Weighted average of Units Sold / Stock Level).\n` +
             `*   **Our Target Speed:** An STI of **4.0 to 8.0** is the sweet spot. It means stock is flying off shelves quickly and making you money without sitting idle.\n` +
             `*   **Too Fast (STI > 8.0):** Danger of stockouts! Your inventory is moving extremely fast and you must order more immediately.\n` +
             `*   **Too Slow (STI < 2.0):** Frozen cash! The stock is "sleeping" on the shelf collecting dust.\n\n` +
             `*If you are not able to understand this, just reply: "Explain more simply" and I will share a bakery story!*`;
    }

    // --- INTENT H: STOCK COVERAGE DAYS ---
    if (q.includes('coverage') || q.includes('how long') || q.includes('last') || q.includes('days of stock')) {
      setLastTopic('coverage');
      return `⏳ **Stock Coverage Days - "Safety Buffer Window"**:\n\n` +
             `This tells you exactly how many days your current shelf stock will last based on active customer demand:\n\n` +
             `*   **Store-Wide Average Coverage:** **${storeCoverage} Days** of operations.\n` +
             `*   **The Golden Rule:** Keep your coverage days *longer* than the time it takes your supplier to deliver a new order. If your supplier takes 5 days to deliver, and you only have 3 days of stock left, you will have 2 days of empty shelves!\n\n` +
             `*Not clear? Ask: "Explain coverage with an example" and I will simplify it!*`;
    }

    // --- INTENT I: REVENUE / FINANCIAL OVERVIEW ---
    if (q.includes('revenue') || q.includes('gross') || q.includes('total money') || q.includes('total sales') || q.includes('income') || q.includes('how much money') || q.includes('sales')) {
      setLastTopic('metrics');
      const totalRev = metrics.total_gross_revenue || 0.0;
      const topCategoryName = categories[0]?.category || "Household";
      const topCategoryRev = categories[0]?.revenue || 0.0;
      const avgMargin = metrics.average_store_margin_pct || 0;
      
      return `🏪 **Store-Wide Revenue Details (Overall Store Income):**\n\n` +
             `*   **Total Gross Revenue:** **₹${totalRev.toLocaleString()}**\n` +
             `*   **Total Units Sold:** ${(metrics.total_units_sold || 0).toLocaleString()} items across shelves.\n` +
             `*   **Average Store Margin:** **${avgMargin}%** (calculated rolling 30-day index).\n` +
             `*   **Top Contributing Category:** **${topCategoryName}** (brought in a solid ₹${topCategoryRev.toLocaleString()}).\n\n` +
             `*Would you like me to pull up details for a particular category (like Dairy, Bakery, etc.) or a specific SKU product?*`;
    }

    // --- INTENT J: FAREWELL / THANKS ---
    const farewells = ['bye', 'goodbye', 'good bye', 'see you', 'thanks', 'thank you', 'thankyou', 'thx', 'farewell', 'take care', 'cya'];
    const isFarewell = farewells.some(fw => q === fw || q.includes(fw));
    if (isFarewell) {
      return `👋 **You're welcome! Happy to help anytime!**\n\n` +
             `It was great chatting with you. Remember, I'm always here monitoring your store's **${products.length || 0} active SKUs** in real time.\n\n` +
             `Whenever you need inventory insights, stockout alerts, or category breakdowns, just open me up again. **Your shelves are in good hands!** 🛒\n\n` +
             `*Come back anytime — I don't take coffee breaks!* ☕`;
    }

    // --- INTENT K: IDENTITY / HELP ---
    const isIdentity = q.includes('who are you') || q.includes('what can you do') || q === 'help' || q.includes('your name') || q.includes('what are you') || q.includes('capabilities') || q.includes('features');
    if (isIdentity) {
      return `🤖 **I'm the CogniFlow Retail Co-Pilot!**\n\n` +
             `I'm an AI-powered store assistant embedded directly inside the CogniFlow Intelligence Platform. Here's what I can do for you:\n\n` +
             `*   🔍 **Search Products** — Ask about any SKU by name or ID for full analytics\n` +
             `*   📊 **Category Analysis** — Break down revenue, margins, and holding costs per department\n` +
             `*   🚨 **Track Stockouts** — Identify critically low inventory and suggest reorder quantities\n` +
             `*   💸 **Capital Leak Detection** — Find overstocked items draining your cash flow\n` +
             `*   📈 **Explain Metrics** — STI, Coverage Days, Margins explained in plain retail English\n` +
             `*   🥛 **Expiry Monitoring** — Flag products approaching spoilage with markdown strategies\n` +
             `*   🧠 **AI System Insights** — Explain how our ML models and agents work\n` +
             `*   🗺️ **Dashboard Navigation** — Guide you through all 5 pages of the platform\n\n` +
             `*Just type your question in plain English and I'll handle the rest!*`;
    }

    // --- INTENT L: COMPLIMENTS ---
    const compliments = ['good job', 'great work', 'awesome', 'nice work', 'well done', 'amazing', 'brilliant', 'excellent', 'fantastic', 'impressive', 'cool', 'love it', 'perfect'];
    const isCompliment = compliments.some(c => q === c || q.includes(c));
    if (isCompliment) {
      return `😊 **Thank you so much! That means a lot!**\n\n` +
             `I'm always working behind the scenes to keep your store intelligence sharp and actionable. Glad I could help!\n\n` +
             `Is there anything else you'd like to explore? I can pull up **stockout alerts**, **category breakdowns**, **expiry risks**, or dive deep into any specific product! 🚀`;
    }

    // --- INTENT M: ABOUT PROJECT / SYSTEM ---
    if (q.includes('cogniflow') || q.includes('about system') || q.includes('about project') || q.includes('about this') || q.includes('what is this system') || q.includes('tell me about the platform')) {
      return `🧠 **About CogniFlow — AI-Powered Multi-Agent Retail Intelligence Platform**\n\n` +
             `CogniFlow is a **next-generation retail operations platform** that combines multiple AI/ML models with an autonomous agent swarm to deliver real-time store intelligence.\n\n` +
             `**Core AI Models:**\n` +
             `*   🌲 **XGBoost** — Gradient-boosted decision trees for baseline demand forecasting\n` +
             `*   🔮 **Temporal Fusion Transformer (TFT)** — Deep learning model capturing complex temporal patterns, seasonality, and promotional effects\n` +
             `*   🕸️ **GraphSAGE GNN** — Graph Neural Network analyzing product co-purchase patterns to generate cross-sell recommendations\n\n` +
             `**Autonomous Agents:**\n` +
             `*   🔍 **Scout Agent** — Feature engineering from raw sales data\n` +
             `*   📈 **Demand Agent** — ML-based demand forecasting\n` +
             `*   📦 **Inventory Agent** — Automated restock decisions\n` +
             `*   💼 **Analyst Agent** — Financial reporting and advisory\n\n` +
             `All agents work together in a coordinated swarm to deliver end-to-end retail intelligence from raw data to actionable decisions!`;
    }

    // --- INTENT N: AI / ML EXPLANATION ---
    if (q.includes('machine learning') || q.includes('neural network') || q.includes('how does ai work') || q.includes('how does the ai') || q.includes('model') || q.includes('algorithm') || q.includes('xgboost') || q.includes('tft') || q.includes('graphsage') || q.includes('gnn') || q.includes('how does ai')) {
      setLastTopic('forecast');
      return `🧠 **CogniFlow's 3-Model AI Ensemble Architecture**\n\n` +
             `Our system uses a powerful **3-model ensemble** that combines different AI approaches for maximum accuracy:\n\n` +
             `**1. 🌲 XGBoost (Baseline Demand Predictor)**\n` +
             `*   Gradient-boosted decision trees that analyze historical sales patterns\n` +
             `*   Captures feature relationships: price elasticity, day-of-week effects, stock levels\n` +
             `*   Fast, interpretable, and highly accurate for tabular retail data\n\n` +
             `**2. 🔮 Temporal Fusion Transformer (TFT)**\n` +
             `*   Deep learning architecture designed specifically for time-series forecasting\n` +
             `*   Captures complex **seasonal patterns**, **promotional lift**, and **trend shifts**\n` +
             `*   Uses multi-head attention to focus on the most important time steps\n\n` +
             `**3. 🕸️ GraphSAGE GNN (Co-Purchase Graph)**\n` +
             `*   Graph Neural Network that maps product relationships as a **co-purchase graph**\n` +
             `*   If customers who buy Product A also buy Product B, the GNN learns that link\n` +
             `*   Generates **cross-sell recommendations** and **demand spillover predictions**\n\n` +
             `*The 3 models vote together — XGBoost provides the baseline, TFT adjusts for time patterns, and GNN adds relational intelligence. This ensemble is far more robust than any single model!*`;
    }

    // --- INTENT O: AGENT EXPLANATION ---
    if (q.includes('agents') || q.includes('tell me about agents') || q.includes('swarm') || q.includes('agent system') || q.includes('what agents')) {
      return `🤖 **CogniFlow's 4-Agent Autonomous Swarm**\n\n` +
             `Our platform runs **4 specialized AI agents** that work together in a coordinated pipeline:\n\n` +
             `**1. 🔍 Scout Agent (Feature Engineering)**\n` +
             `*   Ingests raw sales transactions and product catalog data\n` +
             `*   Engineers 20+ demand features: rolling averages, price deltas, seasonality flags, shelf-life urgency scores\n` +
             `*   Prepares the feature matrix for downstream ML models\n\n` +
             `**2. 📈 Demand Agent (ML Forecasting)**\n` +
             `*   Runs the 3-model ensemble (XGBoost + TFT + GraphSAGE GNN)\n` +
             `*   Produces 7-day and 30-day demand forecasts per SKU\n` +
             `*   Calculates confidence intervals and prediction uncertainty\n\n` +
             `**3. 📦 Inventory Agent (Restock Decisions)**\n` +
             `*   Compares forecasted demand against current stock levels\n` +
             `*   Applies safety stock formula: **Safety Stock = Z × σ × √(Lead Time)**\n` +
             `*   Issues verdicts: **REORDER**, **HOLD**, or **LIQUIDATE** per SKU\n\n` +
             `**4. 💼 Analyst Agent (Financial Reporting)**\n` +
             `*   Aggregates all pipeline outputs into financial summaries\n` +
             `*   Calculates margin leaks, carrying costs, and stockout revenue risks\n` +
             `*   Generates the **Global Store Report** with category breakdowns and advisory notes\n\n` +
             `*All 4 agents execute in sequence: Scout → Demand → Inventory → Analyst, forming a complete intelligence pipeline from raw data to business decisions!*`;
    }

    // --- INTENT P: EXPIRY / SPOILAGE ---
    if (q.includes('expir') || q.includes('spoil') || q.includes('shelf life') || q.includes('freshness') || q.includes('perish')) {
      setLastTopic('expiry');
      const expiryProducts = products.filter(p => p.expiry_status === 'CRITICAL' || p.expiry_status === 'WARNING');
      const criticalCount = expiryProducts.filter(p => p.expiry_status === 'CRITICAL').length;
      const warningCount = expiryProducts.filter(p => p.expiry_status === 'WARNING').length;

      if (expiryProducts.length > 0) {
        const sorted = [...expiryProducts].sort((a, b) => (a.days_remaining || 999) - (b.days_remaining || 999)).slice(0, 5);
        let response = `🥛 **Freshness & Spoilage Risk Audit (${expiryProducts.length} Items Flagged)**\n\n` +
                       `*   🔴 **Critical Expiry:** **${criticalCount} items** — approaching spoilage deadline\n` +
                       `*   🟡 **Warning Expiry:** **${warningCount} items** — shelf life running low\n\n` +
                       `**Top ${sorted.length} Most Urgent Items:**\n\n`;
        sorted.forEach((p, index) => {
          const isCritical = p.expiry_status === 'CRITICAL';
          const action = isCritical ? '🔴 Flat 50% Markdown immediately' : '🟡 25% Dynamic Cashback promotion';
          response += `${index + 1}. **${p.product_name}** (SKU #${p.product_id})\n` +
                      `   * Days Remaining: **${p.days_remaining || 'N/A'} days** | Status: **${p.expiry_status}**\n` +
                      `   * Stock on Shelf: **${p.stock_level} units** | At Risk Value: **₹${(p.stock_level * p.avg_price).toLocaleString()}**\n` +
                      `   * Suggested Action: ${action}\n\n`;
        });
        if (expiryProducts.length > 5) {
          response += `*...and ${expiryProducts.length - 5} more items with expiry concerns in the database.*\n\n`;
        }
        response += `*Strategy:* It's better to sell at a discount and recover partial revenue than to dispose of expired stock at 100% loss. Act fast on the critical items!`;
        return response;
      }
      return `🟢 **FRESHNESS CHECK PASSED:** Great news! No products are currently flagged as CRITICAL or WARNING for expiry. Your shelf rotation strategy is working well!\n\n` +
             `*I'll keep monitoring. If any items approach their shelf life limits, I'll flag them immediately.*`;
    }

    // --- INTENT Q: MARGIN / PROFIT (Store-Wide) ---
    if ((q.includes('margin') || q.includes('profit rate') || q.includes('profit percentage') || q.includes('profit margin')) && !targetProduct) {
      setLastTopic('metrics');
      const avgMargin = metrics.average_store_margin_pct || 0;
      let response = `💰 **Store-Wide Profit Margin Analysis**\n\n` +
                     `*   **Average Store Margin:** **${avgMargin}%** (rolling 30-day weighted average)\n\n`;
      if (categories.length > 0) {
        response += `**Per-Category Margin Breakdown:**\n\n`;
        [...categories].sort((a, b) => b.average_margin_pct - a.average_margin_pct).forEach((cat, i) => {
          const indicator = cat.average_margin_pct >= avgMargin ? '🟢' : '🔻';
          response += `${i + 1}. ${indicator} **${cat.category}** — Margin: **${cat.average_margin_pct}%** | Revenue: ₹${cat.revenue.toLocaleString()}\n`;
        });
        response += `\n*Categories marked 🟢 are above-average performers. Categories marked 🔻 may benefit from pricing optimization or promotional strategy adjustments.*`;
      }
      return response;
    }

    // --- INTENT R: CATEGORY BREAKDOWN ---
    if (q.includes('all categories') || q.includes('category breakdown') || q.includes('department breakdown') || q.includes('all departments') || q.includes('category overview')) {
      setLastTopic('metrics');
      if (categories.length > 0) {
        let response = `📊 **Full Category Performance Breakdown (${categories.length} Departments)**\n\n`;
        [...categories].sort((a, b) => b.revenue - a.revenue).forEach((cat, i) => {
          response += `${i + 1}. **${cat.category}**\n` +
                      `   * Revenue: **₹${cat.revenue.toLocaleString()}** | Units Sold: ${cat.units_sold.toLocaleString()}\n` +
                      `   * Profit Margin: **${cat.average_margin_pct}%** | Carrying Cost: ₹${(cat.estCarryingCost || 0).toLocaleString()}/mo\n\n`;
        });
        response += `*Strategy:* Focus promotional budgets on high-margin categories and consider markdown clearances for categories with disproportionately high carrying costs relative to revenue!`;
        return response;
      }
      return `📊 **Category data is currently loading.** Please wait a moment for the analytics pipeline to refresh and try again!`;
    }

    // --- INTENT S: DASHBOARD NAVIGATION ---
    if (q.includes('dashboard') || q.includes('navigate') || q.includes('pages') || q.includes('where do i') || q.includes('how to use') || q.includes('guide me')) {
      return `🗺️ **CogniFlow Platform Navigation Guide**\n\n` +
             `The platform has **5 main pages**, each designed for a specific workflow:\n\n` +
             `**1. 🧠 Intelligence Page**\n` +
             `*   Store-wide KPI overview with live metrics\n` +
             `*   Product deep-dive: select any SKU to see full analytics, demand forecasts, and agent verdicts\n\n` +
             `**2. 👨‍💼 Manager Console**\n` +
             `*   Restock simulation: click "Simulate Shelf Refill" to trigger AI-powered restocking\n` +
             `*   AI model training: retrain XGBoost and TFT models on latest sales data\n\n` +
             `**3. 📊 Business Analyst**\n` +
             `*   Financial leak reporting: identify capital drains, margin erosion, and stockout losses\n` +
             `*   Category-level financial deep dives\n\n` +
             `**4. 📋 Reports**\n` +
             `*   Historical sales charts and trend analysis\n` +
             `*   Export-ready data visualizations\n\n` +
             `**5. 🤖 Agents**\n` +
             `*   AI system architecture overview\n` +
             `*   Monitor agent pipeline status and processing logs\n\n` +
             `*Use the sidebar navigation on the left to switch between pages. I'm available on every page via the chat icon!*`;
    }

    // --- INTENT T: REAL-TIME / SSE ---
    if (q.includes('real time') || q.includes('realtime') || q.includes('live') || q.includes('streaming') || q.includes('sse') || q.includes('auto refresh') || q.includes('auto-refresh')) {
      return `⚡ **Real-Time Streaming Architecture (SSE)**\n\n` +
             `CogniFlow uses **Server-Sent Events (SSE)** to push live updates to all connected dashboards:\n\n` +
             `**How It Works:**\n` +
             `*   📡 Every **sale transaction** or **restock event** recorded in the database triggers an SSE broadcast\n` +
             `*   🔄 All connected browser dashboards receive the event **instantly** (no page refresh needed)\n` +
             `*   📊 Metrics, charts, and KPIs automatically **recalculate and re-render** on every event\n` +
             `*   🧹 Cache eviction ensures you always see the **freshest data** — stale metrics are purged immediately\n` +
             `*   ⚙️ The feature pipeline **recalculates** product features in real time for the ML models\n\n` +
             `**Why SSE (not WebSockets)?**\n` +
             `SSE is a one-way server-to-client channel — perfect for our use case where the server pushes updates and clients just listen. It's simpler, auto-reconnects on failure, and works over standard HTTP!\n\n` +
             `*This means your dashboard is always live. No manual refresh button needed!*`;
    }

    // --- INTENT U: DATABASE / TECH STACK ---
    if (q.includes('database') || q.includes('postgresql') || q.includes('postgres') || q.includes('tech stack') || q.includes('technology') || q.includes('architecture')) {
      return `🗄️ **CogniFlow Technical Architecture & Data Layer**\n\n` +
             `**Database: PostgreSQL**\n` +
             `*   📦 **Sales Table:** 310,000+ transaction records with timestamps, quantities, prices, and promotional flags\n` +
             `*   🏷️ **Products Table:** 13,000+ SKUs with category, brand, pricing, shelf life, and supplier metadata\n` +
             `*   🧬 **ProductFeatures Table:** ML-engineered features per SKU — rolling averages, price elasticity, demand velocity, seasonality scores\n\n` +
             `**Caching Layer:**\n` +
             `*   ⚡ **Redis** for high-speed metric caching (with automatic fallback to **in-memory cache** if Redis is unavailable)\n` +
             `*   Cache eviction triggered on every SSE event to ensure data freshness\n\n` +
             `**Backend:** Node.js + Express REST API with SSE streaming endpoints\n` +
             `**Frontend:** React 18 with real-time SSE listeners and dynamic chart rendering\n` +
             `**ML Pipeline:** Python (scikit-learn, PyTorch, DGL) for model training and inference\n\n` +
             `*The entire stack is designed for sub-second response times from database query to dashboard update!*`;
    }

    // --- INTENT V: CONFUSED CLARIFICATION ---
    const isConfused = q.includes('understand') || q.includes('confused') || q.includes('what do you mean') || 
                      q.includes('unclear') || q.includes('explain again') || q.includes('simplify') || 
                      q.includes('meaning') || q.includes('help me') || q.includes('too complex') || 
                      q.includes('dont get it') || q.includes('clueless') || q.includes('what?') || 
                      q.includes('huh') || q.includes('retail english') || q.includes('clarify') ||
                      q.includes('explain');
                      
    if (isConfused) {
      if (lastTopic === 'sti') {
        return `🍞 **Let's make "Stock Turnover Speed" (STI) super simple with a Bakery analogy:**\n\nImagine you run a bread shop. \n* If you bake **10 loaves of bread** in the morning, and they all sell out by noon, your shelf speed is lightning fast! Your money is moving, and no bread gets dry. This is a **high/healthy Stock Turnover (STI)**.\n* But if you bake **100 loaves** and only **2** sell all day, the remaining 98 sit on the shelf, get stale, and you lose money. This is a **low Stock Turnover**.\n\nFor **${activeSKU !== 'None' ? activeSKU : 'your products'}**, we want to keep stock moving at a healthy pace so your money isn't frozen in dusty boxes!\n\n*Does this bakery story make it easier to understand? Ask me anything else!*`;
      }
      if (lastTopic === 'coverage') {
        return `⏳ **Let's simplify "Safety Buffer Window" (Stock Coverage Days) using a Water Jug analogy:**\n\nImagine you have a water filter at home that holds **5 liters** of water. If you drink exactly **1 liter per day**, your water will last you for **5 days** before running completely dry. That 5 days is your **Safety Buffer Window (Stock Coverage)**.\n\nNow, if the water delivery person takes **7 days** to bring a new bottle of water, you will have a **2-day gap** (Days 6 and 7) where you are thirsty with an empty jug!\n\nOur system checks your coverage days. If your safety buffer drops below the time your supplier takes to deliver, we sound the alarm so you order a refill *before* shelves go completely dry.\n\n*Does that make sense? Let me know if you need another example!*`;
      }
      if (lastTopic === 'capital_leak') {
        return `💸 **Let's simplify "Rent on Dusty Stock" (Capital Leak / Holding Cost) using a Toy Shop analogy:**\n\nImagine you bought a giant teddy bear for ₹1,000 to sell in your shop. If that teddy bear sits on your shelf for 6 months without being sold:\n1. **Frozen Cash:** Your ₹1,000 is stuck inside that teddy bear. You cannot use that money to buy popular toy cars that children are actually asking for today.\n2. **Wasted Space:** That giant teddy bear takes up a big shelf that could have held 10 fast-selling toys instead.\n\nThat "frozen cash" and wasted space is what we call a **Capital Leak**. Our system calculates exactly how much money is sitting idle on your shelves so you can run a **BOGO (Buy One Get One) promotion** to free up your cash!\n\n*Does this toy shop story help?*`;
      }
      if (lastTopic === 'expiry') {
        return `🥛 **Let's make "Freshness Spoilage Risk" super simple with a Milk analogy:**\n\nIf you buy a carton of milk, it has a strict expiration date. If it sits on the shelf past that date, it spoils, you have to throw it in the dustbin, and you lose 100% of the money. That is a **Spoilage Loss**.\n\nOur assistant keeps a list of expiration dates. If we see a batch of dairy or grocery items is 15 days away from spoiling, we tell you: *\"Put a Flat 50% discount on this batch immediately!\"* It is much better to sell it at half-price today and recover ₹50 than to throw away ₹100 tomorrow.\n\n*Is this freshness strategy clear?*`;
      }
      if (lastTopic === 'forecast') {
        return `🔮 **Let's simplify the "AI Sales Predictor" using a Weather Forecast analogy:**\n\nJust like predicting if it will rain tomorrow requires looking at cloud patterns, wind speed, and humidity, predicting how many sodas you will sell next week requires looking at multiple patterns:\n1. **Weekly Seasons:** Does a hot Saturday bring in 3x more soda buyers than a cold Monday?\n2. **Price Shifts:** If you give a ₹10 discount on chips, how many *extra* bags will sell?\n\nOur smart system automatically merges these two brains to give you a highly accurate prediction of what customers will buy next week. This way, you don't order too much or run out.\n\n*Would you like to see the forecast for a specific product on your list?*`;
      }
      if (lastTopic === 'metrics') {
        return `🏪 **Let's translate your Overall Store Metrics into simple shopkeeper terms:**\n\n* **Dangerously Empty Shelves (Critical Stockout Count):** The number of items that have completely run out. When customers walk in and see empty shelves, they leave disappointed.\n* **Locked-Out Profit Risk (Stockout Margin Leak):** The potential profit margin you are losing *right now* because customers want to buy items, but you don't have them on shelves.\n* **Rent on Dusty Stock (Monthly Holding Cost):** The money you are wasting by letting too many boxes of slow-moving items pile up in your backroom.\n* **Take-Home Profit Rate (Average Margin):** The average percentage of sales revenue that goes directly into your pocket as pure profit.\n\n*Which of these key numbers would you like to discuss or improve?*`;
      }
      if (lastTopic === 'active_sku') {
        return `🍎 **Let's explain the Product Advisory Parameters in simple retail words:**\n\n* **Stock on Hand:** The actual physical items currently sitting on your store shelves.\n* **System Verdict:** The smart decision recommending whether you should **REORDER** immediately to avoid empty shelves, or **HOLD** because you already have enough stock.\n* **Sales Speed (Avg Daily Sales):** The average number of items customers buy from you every single day.\n\n*Just click on any product on the left, and I will analyze these parameters for that specific item!*`;
      }
    }

    // --- Default Fallback ---
    setLastTopic('metrics');
    return `💡 **Retail Co-Pilot Assistant:**\n\n` +
           `I am currently tracking **${products.length || 0} active product SKUs** in your database.\n\n` +
           `Ask me anything in plain retail terms! For example:\n` +
           `1. *"What is the revenue of Harpic Lite?"* (Product-specific revenue check)\n` +
           `2. *"Show worst stockouts"* (Stockout list audits)\n` +
           `3. *"Where is our money locked up?"* (Overstock listings)\n` +
           `4. *"What is our store turnover index (STI)?"* (Dynamic turnover calculations)\n` +
           `5. *"What is the average margin of Household?"* (Category report analytics)\n\n` +
           `*If you are not able to understand any term, just type \"Simplify\" and I will share a simple story!*`;
  };

  const handleSendMessage = (text) => {
    if (!text.trim()) return;
    
    const userMsg = {
      sender: 'user',
      text: text,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    
    setMessages(prev => [...prev, userMsg]);
    setInputValue('');
    setIsTyping(true);

    // Simulate AI thinking / typing
    setTimeout(() => {
      const responseText = getAIResponse(text);
      const aiMsg = {
        sender: 'ai',
        text: responseText,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, aiMsg]);
      setIsTyping(false);
    }, 650);
  };

  const promptPills = [
    "🚨 Run out of stock?",
    "💸 Money locked on shelves?",
    "📈 Explain Stock Turnover (STI)",
    "⏳ Explain Coverage Days",
    "🥛 Spoilage/Expiry Risk?",
    "📊 Category Breakdown",
    "🤖 How does AI work?",
    "💡 I don't understand"
  ];

  return (
    <div style={{
      position: 'fixed',
      right: '2.5rem',
      bottom: '7.5rem',
      width: '420px',
      height: '600px',
      borderRadius: '2rem',
      background: 'rgba(17, 24, 39, 0.95)',
      backdropFilter: 'blur(20px)',
      border: '1px solid var(--outline-variant)',
      boxShadow: '0 30px 70px rgba(0,0,0,0.6)',
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
      zIndex: 100,
      animation: 'fadeIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards'
    }}>
      {/* Header */}
      <div style={{
        padding: '1.5rem',
        borderBottom: '1px solid var(--outline)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        background: 'rgba(255, 255, 255, 0.02)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{
            width: '10px',
            height: '10px',
            borderRadius: '50%',
            background: 'var(--secondary)',
            boxShadow: '0 0 10px var(--secondary)',
            animation: 'pulse 2s infinite'
          }}></div>
          <div>
            <h4 style={{ margin: 0, fontSize: '0.9375rem', fontWeight: 900, color: 'white' }}>CogniFlow Retail Co-Pilot</h4>
            <span style={{ fontSize: '0.625rem', color: 'var(--on-surface-variant)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Store Assistant</span>
          </div>
        </div>
        <button
          onClick={onClose}
          style={{
            background: 'transparent',
            border: 'none',
            color: 'var(--on-surface-variant)',
            cursor: 'pointer',
            padding: '0.25rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'color 0.2s'
          }}
          onMouseEnter={e => e.currentTarget.style.color = 'white'}
          onMouseLeave={e => e.currentTarget.style.color = 'var(--on-surface-variant)'}
        >
          <span className="material-symbols-outlined" style={{ fontSize: '1.25rem' }}>close</span>
        </button>
      </div>

      {/* Messages */}
      <div style={{
        flex: 1,
        padding: '1.5rem',
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: '1.25rem',
        scrollbarWidth: 'none'
      }}>
        {messages.map((msg, index) => {
          const isAI = msg.sender === 'ai';
          return (
            <div
              key={index}
              style={{
                alignSelf: isAI ? 'flex-start' : 'flex-end',
                maxWidth: '85%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: isAI ? 'flex-start' : 'flex-end'
              }}
            >
              <div style={{
                background: isAI ? 'rgba(255,255,255,0.03)' : 'var(--primary)',
                border: isAI ? '1px solid var(--outline)' : 'none',
                color: 'white',
                padding: '0.85rem 1.15rem',
                borderRadius: isAI ? '0 1.25rem 1.25rem 1.25rem' : '1.25rem 1.25rem 0 1.25rem',
                fontSize: '0.8125rem',
                lineHeight: '1.6',
                whiteSpace: 'pre-line',
                boxShadow: isAI ? 'none' : '0 10px 20px var(--primary-glow)'
              }}>
                {msg.text.split('**').map((chunk, i) => i % 2 === 1 ? <strong key={i} style={{ color: isAI ? 'var(--primary)' : 'white' }}>{chunk}</strong> : chunk)}
              </div>
              <span style={{ fontSize: '0.625rem', color: 'var(--on-surface-variant)', marginTop: '0.35rem', fontWeight: 600 }}>{msg.time}</span>
            </div>
          );
        })}
        {isTyping && (
          <div style={{ alignSelf: 'flex-start', display: 'flex', gap: '0.35rem', padding: '0.85rem 1.15rem', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--outline)', borderRadius: '0 1.25rem 1.25rem 1.25rem' }}>
            <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--on-surface-variant)', animation: 'pulse 1.2s infinite' }}></div>
            <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--on-surface-variant)', animation: 'pulse 1.2s infinite 0.2s' }}></div>
            <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--on-surface-variant)', animation: 'pulse 1.2s infinite 0.4s' }}></div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Prompt Pills */}
      <div style={{
        padding: '0.5rem 1.25rem',
        display: 'flex',
        gap: '0.5rem',
        overflowX: 'auto',
        scrollbarWidth: 'none',
        background: 'rgba(0,0,0,0.1)'
      }}>
        {promptPills.map((pill, i) => (
          <button
            key={i}
            onClick={() => handleSendMessage(pill.substring(2))}
            style={{
              padding: '0.4rem 0.85rem',
              background: 'rgba(255,255,255,0.03)',
              border: '1px solid var(--outline)',
              color: 'var(--on-surface-variant)',
              borderRadius: '99px',
              fontSize: '0.6875rem',
              fontWeight: 800,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              transition: 'all 0.2s'
            }}
            onMouseEnter={e => {
              e.currentTarget.style.borderColor = 'var(--primary)';
              e.currentTarget.style.color = 'white';
              e.currentTarget.style.background = 'rgba(59,130,246,0.05)';
            }}
            onMouseLeave={e => {
              e.currentTarget.style.borderColor = 'var(--outline)';
              e.currentTarget.style.color = 'var(--on-surface-variant)';
              e.currentTarget.style.background = 'rgba(255,255,255,0.03)';
            }}
          >
            {pill}
          </button>
        ))}
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => { e.preventDefault(); handleSendMessage(inputValue); }}
        style={{
          padding: '1.25rem',
          borderTop: '1px solid var(--outline)',
          display: 'flex',
          gap: '0.75rem',
          background: 'rgba(255, 255, 255, 0.01)'
        }}
      >
        <input
          type="text"
          placeholder="Ask in simple retail terms..."
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          style={{
            flex: 1,
            background: 'rgba(255, 255, 255, 0.03)',
            border: '1px solid var(--outline)',
            borderRadius: '0.75rem',
            padding: '0.75rem 1rem',
            color: 'white',
            fontSize: '0.8125rem',
            outline: 'none',
            transition: 'border-color 0.2s'
          }}
          onFocus={e => e.target.style.borderColor = 'var(--primary)'}
          onBlur={e => e.target.style.borderColor = 'var(--outline)'}
        />
        <button
          type="submit"
          style={{
            background: 'var(--primary)',
            color: 'white',
            border: 'none',
            borderRadius: '0.75rem',
            width: '2.75rem',
            height: '2.75rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            boxShadow: '0 6px 15px var(--primary-glow)',
            transition: 'transform 0.2s'
          }}
          onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
          onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
        >
          <span className="material-symbols-outlined" style={{ fontSize: '1.25rem' }}>send</span>
        </button>
      </form>
    </div>
  );
};

export default Chatbot;
