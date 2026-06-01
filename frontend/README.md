# CogniFlow Dashboard — React Frontend

Autonomous demand forecasting and supply chain optimization dashboard, built in React.

## Stack
- React 18
- CSS Variables (no external CSS framework needed)
- Google Material Symbols for icons
- Google Fonts (Inter)

## Project Structure

```
frontend/
├── public/
│   └── index.html          # HTML shell with Google Fonts
├── src/
│   ├── components/
│   │   ├── Sidebar.jsx       # Left nav with dataset upload
│   │   ├── TopBar.jsx        # Fixed top header with tabs
│   │   ├── HeroSection.jsx   # Title + search bar with autocomplete
│   │   ├── AgentGrid.jsx     # 4 AI agent status cards
│   │   ├── DemandChart.jsx   # SVG chart + Restock Verdict panel
│   │   ├── BottomStats.jsx   # Inventory / Revenue / Wastage stats
│   │   └── PipelineLogs.jsx  # Live terminal log viewer
│   ├── App.jsx               # Root layout
│   ├── index.css             # Global styles & design tokens
│   └── index.js              # Entry point
└── package.json
```

## Getting Started

### 1. Install dependencies
```bash
cd frontend
npm install
```

### 2. Start development server
```bash
npm start
```
Opens at http://localhost:3000

### 3. Build for production
```bash
npm run build
```
Outputs to `build/` folder.

## Design System

All colors are CSS variables defined in `src/index.css` following the **Synthetic Oracle** design system:

| Token | Value | Usage |
|-------|-------|-------|
| `--primary` | `#adc6ff` | Focus, active states |
| `--secondary` | `#44e2cd` | Success, completed |
| `--tertiary` | `#ffb95f` | Warnings |
| `--surface` | `#0d1322` | Background |
| `--surface-container-low` | `#151b2b` | Cards, sidebar |

## Features
- ✅ Pixel-accurate match to the Stitch design template
- ✅ Live pipeline logs with auto-scroll (new entries every 3.5s)
- ✅ Searchable SKU autocomplete
- ✅ Approve Order button with state feedback
- ✅ Animated pulsing agent status indicators
- ✅ Hover effects on all interactive elements
- ✅ Floating action button
- ✅ Responsive grid layouts
