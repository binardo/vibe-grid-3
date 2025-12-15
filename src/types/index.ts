export type CellStatus = 'idle' | 'queued' | 'running' | 'streaming' | 'complete' | 'error' | 'cancelled';

export type DynamicTokenType = 
  | 'company_name'
  | 'sedol'
  | 'current_date'
  | 'current_time'
  | 'forward_looking_hypothesis'
  | 'company_fundamentals'
  | 'latest_earnings_call'
  | 'latest_earnings_call_date'
  | 'latest_filing_date'
  | 'latest_filing_summary'
  | 'latest_broker_reports'
  | 'cell_output';

export interface DynamicToken {
  id: string;
  type: DynamicTokenType;
  label: string;
  columnId?: string;
  columnName?: string;
}

export interface PromptSegment {
  id: string;
  type: 'text' | 'token';
  content?: string;
  token?: DynamicToken;
}

export type ToolType = 'web_search' | 'latest_filing' | 'latest_earnings_call' | 'latest_broker_reports' | 'file_upload';

export interface Tool {
  id: string;
  type: ToolType;
  label: string;
  fileUrl?: string;
}

export type ModelId = 
  | 'gpt-5-nano-minimal'
  | 'gpt-5-nano-low'
  | 'gpt-5-nano-medium'
  | 'gpt-5-nano-high'
  | 'gpt-5-mini-minimal'
  | 'gpt-5-mini-low'
  | 'gpt-5-mini-medium'
  | 'gpt-5-mini-high'
  | 'gpt-5.2-minimal'
  | 'gpt-5.2-low'
  | 'gpt-5.2-medium'
  | 'gpt-5.2-high'
  | 'o4-mini-deep-research';

export interface ModelOption {
  id: ModelId;
  label: string;
  family: string;
  effort: string;
}

export interface Company {
  sedol: string;
  company_name: string;
  short_name: string;
  sector?: string;
  industry?: string;
  region?: string;
  country?: string;
  source?: 'single' | 'watchlist' | 'strategy';
  strategyCode?: string;
  forwardLookingHypothesis?: string;
}

export interface Strategy {
  strategy: string;
  strategy_code: string;
  strategy_asset_type: string;
  main_representative_portfolio_icon_code: string;
}

export interface CellMetadata {
  model: ModelId;
  tokensIn: number;
  tokensOut: number;
  dateTime: string;
  cost: number;
  toolsUsed: ToolType[];
  executionCount: number;
}

export interface CellCallLog {
  request: {
    method: string;
    url: string;
    headers: Record<string, string>;
    body: unknown;
  };
  response: {
    status: number;
    headers: Record<string, string>;
    body: unknown;
  };
}

export interface Cell {
  id: string;
  rowId: string;
  columnId: string;
  status: CellStatus;
  output: string;
  error?: string;
  renderedPrompt?: string;
  metadata?: CellMetadata;
  callLog?: CellCallLog;
  queuePosition?: number;
  abortController?: AbortController;
}

export interface Column {
  id: string;
  name: string;
  isDefaultName: boolean;
  promptSegments: PromptSegment[];
  tools: Tool[];
  model: ModelId;
  autoRun: boolean;
  order: number;
  aggregationPrompt?: {
    segments: PromptSegment[];
    autoRun: boolean;
  };
  aggregationOutput?: string;
  aggregationStatus?: CellStatus;
  aggregationError?: string;
}

export interface Row {
  id: string;
  company: Company;
  order: number;
}

export type ScheduleTriggerType = 'time' | 'new_filing' | 'new_earnings_call';

export interface ScheduleConfig {
  enabled: boolean;
  triggerType: ScheduleTriggerType;
  recurrence?: string;
  time?: string;
  triggers?: ScheduleTriggerType[];
}

export interface Grid {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  schedule?: ScheduleConfig;
  rows: Row[];
  columns: Column[];
  cells: Record<string, Cell>;
}

export interface SearchResult {
  type: 'company' | 'strategy' | 'watchlist';
  company?: Company;
  strategy?: Strategy;
  watchlistName?: string;
}

export interface Document {
  global_doc_id: string;
  date: string;
  title: string;
  author?: string;
  snippet?: string;
  rdc_org_id: number;
  company_name: string;
  category: string;
  type: string;
  subtype?: string;
  variant?: string;
  filename?: string;
  url?: string;
}

export interface DocumentPage {
  page_no: number;
  text: string;
}

export interface DocumentContent {
  global_doc_id: string;
  title: string;
  category: string;
  type: string;
  pages: DocumentPage[];
}
