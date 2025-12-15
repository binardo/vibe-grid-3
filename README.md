# Generative Grid

A spreadsheet-like web application for running LLM prompts across companies/stocks with streaming outputs, dynamic content insertion, and cell execution management.

## Features

- **Grid Library**: Create, rename, and manage multiple grids with schedule configuration
- **Company Management**: Add companies individually or from strategies/watchlists with debounced search
- **Prompt Columns**: Configure columns with prompts, tools, model selection, and auto-run settings
- **Dynamic Content**: Insert tokens/pills into prompts (company name, SEDOL, dates, document content, prior cell outputs)
- **Cell Execution**: Queue-based execution with 5 concurrent limit, streaming output, and dependency tracking
- **Cell Detail Viewer**: Full-page viewer with Output, Rendered Prompt, Metadata, and Call Log tabs
- **Aggregation Prompts**: Per-column aggregation to summarize results
- **Digital Glass Design**: Frosted glass UI with backdrop blur, animations, and custom scrollbars

## Prerequisites

- Node.js 18+ 
- npm 9+

## Setup

1. Clone the repository:
```bash
git clone https://github.com/binardo/vibe-grid-3.git
cd vibe-grid-3
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file in the root directory (optional, for real API integration):
```env
OPENAI_API_KEY=your_openai_api_key
VITE_API_BASE_URL=https://your-api-base-url.com
VITE_API_KEY=your_api_key
```

If no environment variables are set, the app will use dummy API implementations with sample data.

## Running the App

### Development Mode
```bash
npm run dev
```
The app will be available at `http://localhost:5173`

### Production Build
```bash
npm run build
npm run preview
```

### Linting
```bash
npm run lint
```

## VS Code Integration

The project includes a `.vscode/launch.json` configuration for one-click debugging:

1. Open the project in VS Code
2. Go to the Run and Debug panel (Ctrl+Shift+D / Cmd+Shift+D)
3. Select "Launch Vite Dev Server" or "Debug Vite"
4. Press F5 to start debugging

## Project Structure

```
src/
  components/
    grid/           # Grid-related components (GridTable, CompanySearch, etc.)
    ui/             # shadcn/ui components
  pages/
    GridLibrary.tsx # Grid library page
    GridScreen.tsx  # Main grid screen
  services/
    api.ts          # API service layer (real + dummy)
    openai.ts       # OpenAI integration with streaming
    cellExecutor.ts # Cell execution engine with concurrency control
  store/
    gridStore.ts    # Zustand state management
  types/
    index.ts        # TypeScript type definitions
docs/
  requirements.md   # Full requirements document
  *.jpg/png         # Mockup images and assets
public/
  assets/           # Static assets (background image)
```

## Architecture

- **Frontend**: React + Vite + TypeScript + Tailwind CSS + shadcn/ui
- **State Management**: Zustand store with grid, column, row, cell management
- **Routing**: React Router for Grid Library and Grid Screen navigation
- **Drag & Drop**: @dnd-kit for row and column reordering
- **Design**: Digital Glass aesthetic with backdrop blur, animations, custom scrollbars

## API Integration

The app supports both real and dummy API implementations:

- **Real APIs**: Set `VITE_API_BASE_URL` and `VITE_API_KEY` environment variables
- **Dummy APIs**: Used automatically when environment variables are not set

All API calls are logged to the browser console with method, URL, status, time, and bytes/error.

## Cell Execution

- Maximum 5 concurrent LLM calls
- Dependency tracking for cells that reference prior cell outputs
- Streaming output with real-time updates
- Queue management with position indicators

## License

MIT
