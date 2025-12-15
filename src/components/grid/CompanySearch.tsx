import { useState, useEffect, useRef } from 'react';
import { Search, Building2, TrendingUp, List } from 'lucide-react';
import { useGridStore } from '../../store/gridStore';
import { apiService } from '../../services/api';
import { cellExecutor } from '../../services/cellExecutor';
import type { Company, SearchResult } from '../../types';

interface CompanySearchProps {
  gridId: string;
}

export function CompanySearch({ gridId }: CompanySearchProps) {
  const { strategies, watchlist, addRow, addRows, grids } = useGridStore();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [loadingHoldings, setLoadingHoldings] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }

    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    debounceRef.current = setTimeout(async () => {
      setIsLoading(true);
      try {
        const companies = await apiService.searchCompanies(query, 6);
        
        const companyResults: SearchResult[] = companies.map((c) => ({
          type: 'company' as const,
          company: c,
        }));

        const queryLower = query.toLowerCase();
        const strategyResults: SearchResult[] = strategies
          .filter((s) => 
            s.strategy.toLowerCase().includes(queryLower) ||
            s.strategy_code.toLowerCase().includes(queryLower)
          )
          .slice(0, 4)
          .map((s) => ({
            type: 'strategy' as const,
            strategy: s,
          }));

        const watchlistMatch = 'watchlist'.includes(queryLower) || 'my watchlist'.includes(queryLower);
        const watchlistResults: SearchResult[] = watchlistMatch && watchlist.length > 0
          ? [{ type: 'watchlist' as const, watchlistName: 'My Watchlist' }]
          : [];

        setResults([...companyResults, ...strategyResults, ...watchlistResults]);
      } catch (error) {
        console.error('Search failed:', error);
        setResults([]);
      } finally {
        setIsLoading(false);
      }
    }, 500);

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, [query, strategies, watchlist]);

  const handleSelect = async (result: SearchResult) => {
    if (result.type === 'company' && result.company) {
      const company: Company = {
        ...result.company,
        short_name: result.company.short_name || result.company.company_name.split(' ')[0],
        source: 'single',
      };
      addRow(gridId, company);
      
      const updatedGrid = grids.find((g) => g.id === gridId);
      if (updatedGrid) {
        const newRow = updatedGrid.rows.find((r) => r.company.sedol === company.sedol);
        if (newRow) {
          cellExecutor.enqueueCellsForRow(gridId, newRow.id, false);
        }
      }
    } else if (result.type === 'strategy' && result.strategy) {
      setLoadingHoldings(result.strategy.strategy_code);
      try {
        const holdings = await apiService.getStrategyHoldings(result.strategy.strategy_code);
        const companies: Company[] = holdings.map((h) => ({
          ...h,
          short_name: h.short_name || h.company_name.split(' ')[0],
          source: 'strategy',
          strategyCode: result.strategy!.strategy_code,
        }));
        addRows(gridId, companies);
        
        const updatedGrid = grids.find((g) => g.id === gridId);
        if (updatedGrid) {
          const newRowIds = companies
            .map((c) => updatedGrid.rows.find((r) => r.company.sedol === c.sedol)?.id)
            .filter((id): id is string => !!id);
          cellExecutor.enqueueCellsForNewRows(gridId, newRowIds);
        }
      } catch (error) {
        console.error('Failed to load strategy holdings:', error);
      } finally {
        setLoadingHoldings(null);
      }
    } else if (result.type === 'watchlist') {
      setLoadingHoldings('watchlist');
      try {
        const companies: Company[] = watchlist.map((c) => ({
          ...c,
          short_name: c.short_name || c.company_name.split(' ')[0],
          source: 'watchlist',
        }));
        addRows(gridId, companies);
        
        const updatedGrid = grids.find((g) => g.id === gridId);
        if (updatedGrid) {
          const newRowIds = companies
            .map((c) => updatedGrid.rows.find((r) => r.company.sedol === c.sedol)?.id)
            .filter((id): id is string => !!id);
          cellExecutor.enqueueCellsForNewRows(gridId, newRowIds);
        }
      } finally {
        setLoadingHoldings(null);
      }
    }

    setQuery('');
    setResults([]);
    setIsOpen(false);
  };

  const getIcon = (result: SearchResult) => {
    if (result.type === 'company') {
      return <Building2 className="w-4 h-4 text-slate-500" />;
    } else if (result.type === 'strategy') {
      return <TrendingUp className="w-4 h-4 text-slate-500" />;
    } else {
      return <List className="w-4 h-4 text-slate-500" />;
    }
  };

  const getLabel = (result: SearchResult) => {
    if (result.type === 'company' && result.company) {
      return `${result.company.short_name} - ${result.company.company_name}`;
    } else if (result.type === 'strategy' && result.strategy) {
      return result.strategy.strategy;
    } else {
      return result.watchlistName || 'Watchlist';
    }
  };

  return (
    <div className="relative w-96">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setIsOpen(true)}
          onBlur={() => setTimeout(() => setIsOpen(false), 200)}
          placeholder="Add companies, strategies..."
          className="w-full pl-10 pr-4 py-2.5 rounded-xl glass border border-white/40 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all text-slate-700 placeholder:text-slate-400"
        />
        {isLoading && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2">
            <div className="ring-spinner-sm" />
          </div>
        )}
      </div>

      {isOpen && results.length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-2 glass-dropdown rounded-xl overflow-hidden z-50">
          {results.map((result, index) => (
            <button
              key={`${result.type}-${index}`}
              onClick={() => handleSelect(result)}
              disabled={loadingHoldings !== null}
              className="w-full px-4 py-3 flex items-center gap-3 hover:bg-slate-50 transition-colors text-left disabled:opacity-50"
            >
              {loadingHoldings === (result.type === 'strategy' ? result.strategy?.strategy_code : result.type === 'watchlist' ? 'watchlist' : null) ? (
                <div className="ring-spinner-sm" />
              ) : (
                getIcon(result)
              )}
              <span className="text-slate-700">{getLabel(result)}</span>
              {result.type !== 'company' && (
                <span className="ml-auto text-xs text-slate-400 uppercase">
                  {result.type}
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      {isOpen && query && results.length === 0 && !isLoading && (
        <div className="absolute top-full left-0 right-0 mt-2 glass-dropdown rounded-xl p-4 z-50">
          <p className="text-sm text-slate-500 text-center">No results found</p>
        </div>
      )}
    </div>
  );
}
