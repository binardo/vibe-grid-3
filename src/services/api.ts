import type { Company, Strategy, Document, DocumentContent } from '../types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';
const API_KEY = import.meta.env.VITE_API_KEY || '';
const USE_DUMMY = !API_BASE_URL;

const logApiCall = (method: string, url: string, status: number, timeMs: number, bytesOrError: number | string) => {
  const isError = typeof bytesOrError === 'string';
  console.log(
    `[API] ${method} ${url} - ${status} - ${timeMs}ms - ${isError ? `Error: ${bytesOrError}` : `${bytesOrError} bytes`}`
  );
};

const fetchWithAuth = async (url: string, options: RequestInit = {}): Promise<Response> => {
  const startTime = Date.now();
  const headers: Record<string, string> = {
    'accept': 'application/json',
    'accept-version': '1',
    ...(options.headers as Record<string, string> || {}),
  };

  if (API_KEY) {
    headers['Authorization'] = `Bearer ${API_KEY}`;
  }

  try {
    const response = await fetch(url, { ...options, headers });
    const timeMs = Date.now() - startTime;
    
    if (response.ok) {
      const clone = response.clone();
      const text = await clone.text();
      logApiCall(options.method || 'GET', url, response.status, timeMs, text.length);
    } else {
      const errorText = await response.clone().text();
      logApiCall(options.method || 'GET', url, response.status, timeMs, errorText);
    }
    
    return response;
  } catch (error) {
    const timeMs = Date.now() - startTime;
    logApiCall(options.method || 'GET', url, 0, timeMs, String(error));
    throw error;
  }
};

const dummyStrategies: Strategy[] = [
  { strategy: 'LTGG', strategy_code: 'LTGG', strategy_asset_type: 'Global Equity - Equity', main_representative_portfolio_icon_code: 'DPERS' },
  { strategy: 'US Growth', strategy_code: 'USEQUITY', strategy_asset_type: 'US Equity - Equity', main_representative_portfolio_icon_code: 'VANGUS' },
  { strategy: 'Global Alpha', strategy_code: 'GLOBALALPHA', strategy_asset_type: 'Global Equity - Equity', main_representative_portfolio_icon_code: 'VANGLOB' },
  { strategy: 'Japan Growth', strategy_code: 'JAPANGROWTH', strategy_asset_type: 'Japan - Equity', main_representative_portfolio_icon_code: 'WFJAP' },
  { strategy: 'Positive Change', strategy_code: 'Positive Change', strategy_asset_type: 'Global Equity - Equity', main_representative_portfolio_icon_code: 'OCPOSITIVE' },
  { strategy: 'High Growth SaaS', strategy_code: 'HIGHGROWTHSAAS', strategy_asset_type: 'Tech - Equity', main_representative_portfolio_icon_code: 'TECHGR' },
];

const dummyCompanies: Company[] = [
  { sedol: '2046251', company_name: 'Apple Inc.', short_name: 'Apple', sector: 'Information Technology', industry: 'Technology Hardware', region: 'American', country: 'United States' },
  { sedol: '2588173', company_name: 'Microsoft Corporation', short_name: 'Microsoft', sector: 'Information Technology', industry: 'Software', region: 'American', country: 'United States' },
  { sedol: 'BYVY8G0', company_name: 'Alphabet Inc.', short_name: 'Alphabet', sector: 'Communication Services', industry: 'Interactive Media', region: 'American', country: 'United States' },
  { sedol: 'B4TZHH9', company_name: 'Amazon.com Inc.', short_name: 'Amazon', sector: 'Consumer Discretionary', industry: 'Internet & Direct Marketing Retail', region: 'American', country: 'United States' },
  { sedol: '2007849', company_name: 'NVIDIA Corporation', short_name: 'NVIDIA', sector: 'Information Technology', industry: 'Semiconductors', region: 'American', country: 'United States' },
  { sedol: 'BN4Q0L8', company_name: 'Meta Platforms Inc.', short_name: 'Meta', sector: 'Communication Services', industry: 'Interactive Media', region: 'American', country: 'United States' },
  { sedol: 'BSPHGL4', company_name: 'Tesla Inc.', short_name: 'Tesla', sector: 'Consumer Discretionary', industry: 'Automobiles', region: 'American', country: 'United States' },
  { sedol: '2005973', company_name: 'JPMorgan Chase & Co.', short_name: 'JPMorgan', sector: 'Financials', industry: 'Banks', region: 'American', country: 'United States' },
  { sedol: 'B1YXR64', company_name: 'Visa Inc.', short_name: 'Visa', sector: 'Financials', industry: 'IT Services', region: 'American', country: 'United States' },
  { sedol: '2000019', company_name: 'Johnson & Johnson', short_name: 'J&J', sector: 'Health Care', industry: 'Pharmaceuticals', region: 'American', country: 'United States' },
];

const dummyWatchlist: Company[] = [
  { sedol: '2046251', company_name: 'Apple Inc.', short_name: 'Apple', sector: 'Information Technology', industry: 'Technology Hardware', region: 'American', country: 'United States' },
  { sedol: '2588173', company_name: 'Microsoft Corporation', short_name: 'Microsoft', sector: 'Information Technology', industry: 'Software', region: 'American', country: 'United States' },
  { sedol: 'BYVY8G0', company_name: 'Alphabet Inc.', short_name: 'Alphabet', sector: 'Communication Services', industry: 'Interactive Media', region: 'American', country: 'United States' },
];

const dummyDocuments: Document[] = [
  {
    global_doc_id: 'SE-16526988',
    date: '2025-10-29T21:30:00',
    title: 'Edited Transcript of earnings conference call',
    rdc_org_id: 26589,
    company_name: 'Microsoft Corp',
    category: 'external',
    type: 'external_investor_calls',
    subtype: 'earnings_calls',
    variant: 'Earning Conference Call/Presentation',
    filename: 'SE-16526988.txt',
  },
  {
    global_doc_id: 'FI-85165693',
    date: '2025-10-29',
    title: 'Microsoft Corp 10-Q',
    rdc_org_id: 26589,
    company_name: 'Microsoft Corp',
    category: 'external',
    type: 'filing_documents',
    subtype: 'interim_report',
    variant: '10-Q',
    filename: '85165693.pdf',
  },
  {
    global_doc_id: 'ER-112697515858',
    date: '2025-10-30',
    title: 'Reports Good F1Q Results',
    author: 'Mr. Brian J. Schwartz',
    snippet: 'Microsoft F1Q results beat consensus estimates...',
    rdc_org_id: 26589,
    company_name: 'Microsoft Corp',
    category: 'external',
    type: 'broker_research',
    filename: '112697515858.pdf',
  },
];

export const apiService = {
  async getStrategies(): Promise<Strategy[]> {
    if (USE_DUMMY) {
      await new Promise((r) => setTimeout(r, 300));
      return dummyStrategies;
    }

    const response = await fetchWithAuth(`${API_BASE_URL}/strategies`);
    const data = await response.json();
    return data.message || [];
  },

  async searchCompanies(query: string, limit = 6): Promise<Company[]> {
    if (USE_DUMMY) {
      await new Promise((r) => setTimeout(r, 200));
      const filtered = dummyCompanies.filter(
        (c) =>
          c.company_name.toLowerCase().includes(query.toLowerCase()) ||
          c.short_name.toLowerCase().includes(query.toLowerCase()) ||
          c.sedol.toLowerCase().includes(query.toLowerCase())
      );
      return filtered.slice(0, limit).map((c) => ({ ...c, source: 'single' as const }));
    }

    const response = await fetchWithAuth(
      `${API_BASE_URL}/stocks/universe?limit=${limit}&search=${encodeURIComponent(query)}`
    );
    const data = await response.json();
    const results = data.message?.results || [];
    return results.map((c: Company) => ({
      ...c,
      short_name: c.short_name || c.company_name.split(' ')[0],
      source: 'single' as const,
    }));
  },

  async getStrategyHoldings(strategyCode: string): Promise<Company[]> {
    if (USE_DUMMY) {
      await new Promise((r) => setTimeout(r, 500));
      return dummyCompanies.slice(0, 5).map((c) => ({
        ...c,
        source: 'strategy' as const,
        strategyCode,
      }));
    }

    const response = await fetchWithAuth(
      `${API_BASE_URL}/investment-intelligence/portfolios/holdings?portfolio_identifier=${encodeURIComponent(strategyCode)}&portfolio_identifier_type=strategy_code`
    );
    const data = await response.json();
    const holdings = data.holdings?.instrument_holdings || [];
    return holdings.map((h: Company) => ({
      ...h,
      short_name: h.short_name || h.company_name.split(' ')[0],
      source: 'strategy' as const,
      strategyCode,
    }));
  },

  async getWatchlist(): Promise<Company[]> {
    if (USE_DUMMY) {
      await new Promise((r) => setTimeout(r, 300));
      return dummyWatchlist.map((c) => ({ ...c, source: 'watchlist' as const }));
    }

    const response = await fetchWithAuth(
      `${API_BASE_URL}/investors/watchlist?watchlist_name=watchlist`
    );
    const data = await response.json();
    return (data || []).map((c: Company) => ({
      ...c,
      short_name: c.short_name || c.company_name.split(' ')[0],
      source: 'watchlist' as const,
    }));
  },

  async getCompanyDocuments(sedol: string, startDate: string, endDate: string): Promise<Document[]> {
    if (USE_DUMMY) {
      await new Promise((r) => setTimeout(r, 300));
      return dummyDocuments;
    }

    const response = await fetchWithAuth(
      `${API_BASE_URL}/companies/documents?company_identifier=${encodeURIComponent(sedol)}&company_identifier_type=sedol&start_date=${startDate}&end_date=${endDate}&limit=100`
    );
    const data = await response.json();
    return data.message?.documents || [];
  },

  async getDocumentContent(globalDocId: string): Promise<DocumentContent> {
    if (USE_DUMMY) {
      await new Promise((r) => setTimeout(r, 400));
      return {
        global_doc_id: globalDocId,
        title: 'Sample Document',
        category: 'external',
        type: 'filing_documents',
        pages: Array.from({ length: 20 }, (_, i) => ({
          page_no: i + 1,
          text: `This is page ${i + 1} of the document. It contains sample financial information and analysis for the company. The quarterly results show strong performance across all segments with revenue growth of 15% year-over-year.`,
        })),
      };
    }

    const response = await fetchWithAuth(`${API_BASE_URL}/companies/documents/${globalDocId}`);
    return response.json();
  },
};

export default apiService;
