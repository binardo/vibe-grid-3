import { useGridStore } from '../store/gridStore';
import { openaiService } from './openai';
import { apiService } from './api';
import type { Cell, Column, Row, Grid, PromptSegment, DynamicTokenType, Document } from '../types';

const formatDate = (date: Date): string => {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${date.getFullYear()}-${months[date.getMonth()]}-${String(date.getDate()).padStart(2, '0')}`;
};

const formatTime = (date: Date): string => {
  return `${String(date.getHours()).padStart(2, '0')}-${String(date.getMinutes()).padStart(2, '0')}-${String(date.getSeconds()).padStart(2, '0')}`;
};

const findLatestDocument = (documents: Document[], type: 'earnings_call' | 'filing' | 'broker_report'): Document | null => {
  const typeFilters: Record<string, (doc: Document) => boolean> = {
    earnings_call: (doc) => doc.type === 'external_investor_calls' && doc.subtype === 'earnings_calls',
    filing: (doc) => doc.type === 'filing_documents',
    broker_report: (doc) => doc.type === 'broker_research',
  };

  const filtered = documents.filter(typeFilters[type]);
  if (filtered.length === 0) return null;

  return filtered.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];
};

const resolveDocumentContent = async (sedol: string, docType: 'earnings_call' | 'filing' | 'broker_report'): Promise<string> => {
  const endDate = new Date();
  const startDate = new Date();
  startDate.setFullYear(startDate.getFullYear() - 1);

  const documents = await apiService.getCompanyDocuments(
    sedol,
    startDate.toISOString().split('T')[0],
    endDate.toISOString().split('T')[0]
  );

  const latestDoc = findLatestDocument(documents, docType);
  if (!latestDoc) {
    throw new Error(`No ${docType.replace('_', ' ')} found for company in the last year`);
  }

  const content = await apiService.getDocumentContent(latestDoc.global_doc_id);
  const pages = content.pages.slice(0, 20);
  return pages.map((p) => p.text).join('\n\n');
};

const resolveToken = async (
  tokenType: DynamicTokenType,
  row: Row,
  grid: Grid,
  columnId?: string
): Promise<string> => {
  const company = row.company;
  const now = new Date();

  switch (tokenType) {
    case 'company_name':
      return company.company_name;
    case 'sedol':
      return company.sedol;
    case 'current_date':
      return formatDate(now);
    case 'current_time':
      return formatTime(now);
    case 'forward_looking_hypothesis':
      return company.forwardLookingHypothesis || '[No forward looking hypothesis available]';
    case 'company_fundamentals':
      return `Company: ${company.company_name}\nSEDOL: ${company.sedol}\nSector: ${company.sector || 'N/A'}\nIndustry: ${company.industry || 'N/A'}\nCountry: ${company.country || 'N/A'}`;
    case 'latest_earnings_call':
      return await resolveDocumentContent(company.sedol, 'earnings_call');
    case 'latest_earnings_call_date': {
      const endDate = new Date();
      const startDate = new Date();
      startDate.setFullYear(startDate.getFullYear() - 1);
      const docs = await apiService.getCompanyDocuments(company.sedol, startDate.toISOString().split('T')[0], endDate.toISOString().split('T')[0]);
      const latestCall = findLatestDocument(docs, 'earnings_call');
      return latestCall ? new Date(latestCall.date).toISOString().split('T')[0] : '[No earnings call found]';
    }
    case 'latest_filing_date': {
      const endDate = new Date();
      const startDate = new Date();
      startDate.setFullYear(startDate.getFullYear() - 1);
      const docs = await apiService.getCompanyDocuments(company.sedol, startDate.toISOString().split('T')[0], endDate.toISOString().split('T')[0]);
      const latestFiling = findLatestDocument(docs, 'filing');
      return latestFiling ? new Date(latestFiling.date).toISOString().split('T')[0] : '[No filing found]';
    }
    case 'latest_filing_summary':
      return await resolveDocumentContent(company.sedol, 'filing');
    case 'latest_broker_reports':
      return await resolveDocumentContent(company.sedol, 'broker_report');
    case 'cell_output': {
      if (!columnId) return '[Invalid cell reference]';
      const cell = Object.values(grid.cells).find(
        (c) => c.rowId === row.id && c.columnId === columnId
      );
      return cell?.output || '[Cell output not available]';
    }
    default:
      return `[Unknown token: ${tokenType}]`;
  }
};

const renderPrompt = async (
  segments: PromptSegment[],
  row: Row,
  grid: Grid
): Promise<string> => {
  const parts: string[] = [];

  for (const segment of segments) {
    if (segment.type === 'text') {
      parts.push(segment.content || '');
    } else if (segment.type === 'token' && segment.token) {
      const resolved = await resolveToken(
        segment.token.type,
        row,
        grid,
        segment.token.columnId
      );
      parts.push(resolved);
    }
  }

  return parts.join('');
};

const getDependencies = (column: Column): string[] => {
  const deps: string[] = [];
  
  for (const segment of column.promptSegments) {
    if (segment.type === 'token' && segment.token?.type === 'cell_output' && segment.token.columnId) {
      deps.push(segment.token.columnId);
    }
  }

  return deps;
};

const areDependenciesSatisfied = (cell: Cell, column: Column, grid: Grid): boolean => {
  const deps = getDependencies(column);
  
  for (const depColumnId of deps) {
    const depCell = Object.values(grid.cells).find(
      (c) => c.rowId === cell.rowId && c.columnId === depColumnId
    );
    if (!depCell || depCell.status !== 'complete' || !depCell.output) {
      return false;
    }
  }

  return true;
};

class CellExecutor {
  private isProcessing = false;
  private processInterval: ReturnType<typeof setInterval> | null = null;

  start() {
    if (this.processInterval) return;
    this.processInterval = setInterval(() => this.processQueue(), 100);
  }

  stop() {
    if (this.processInterval) {
      clearInterval(this.processInterval);
      this.processInterval = null;
    }
  }

  private async processQueue() {
    if (this.isProcessing) return;
    this.isProcessing = true;

    try {
      const store = useGridStore.getState();
      
      if (store.isPaused) {
        this.isProcessing = false;
        return;
      }

      if (store.runningCells.size >= store.maxConcurrency) {
        this.isProcessing = false;
        return;
      }

      const cellId = store.dequeueCell();
      if (!cellId) {
        this.isProcessing = false;
        return;
      }

      const grid = store.grids.find((g) => g.cells[cellId]);
      if (!grid) {
        this.isProcessing = false;
        return;
      }

      const cell = grid.cells[cellId];
      const column = grid.columns.find((c) => c.id === cell.columnId);
      const row = grid.rows.find((r) => r.id === cell.rowId);

      if (!column || !row) {
        this.isProcessing = false;
        return;
      }

      if (!areDependenciesSatisfied(cell, column, grid)) {
        store.enqueueCell(cellId);
        store.updateCell(grid.id, cellId, { 
          status: 'queued',
          queuePosition: store.executionQueue.length,
        });
        this.isProcessing = false;
        return;
      }

      store.addRunningCell(cellId);
      store.setCellStatus(grid.id, cellId, 'running');

      const abortController = new AbortController();
      store.updateCell(grid.id, cellId, { abortController });

      try {
        const renderedPrompt = await renderPrompt(column.promptSegments, row, grid);
        store.updateCell(grid.id, cellId, { renderedPrompt });
        store.setCellStatus(grid.id, cellId, 'streaming');

        await openaiService.streamCompletion(
          renderedPrompt,
          column.model,
          column.tools.map((t) => t.type),
          {
            onChunk: (chunk) => {
              store.appendCellOutput(grid.id, cellId, chunk);
            },
            onComplete: (metadata, callLog) => {
              store.updateCell(grid.id, cellId, {
                status: 'complete',
                metadata,
                callLog,
              });
              store.removeRunningCell(cellId);
            },
            onError: (error, callLog) => {
              store.updateCell(grid.id, cellId, {
                status: 'error',
                error,
                callLog,
              });
              store.removeRunningCell(cellId);
            },
          },
          abortController.signal
        );
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        store.updateCell(grid.id, cellId, {
          status: 'error',
          error: errorMsg,
        });
        store.removeRunningCell(cellId);
      }
    } finally {
      this.isProcessing = false;
    }
  }

  enqueueCellsForColumn(gridId: string, columnId: string, emptyOnly: boolean) {
    const store = useGridStore.getState();
    const grid = store.grids.find((g) => g.id === gridId);
    if (!grid) return;

    const column = grid.columns.find((c) => c.id === columnId);
    if (!column || !column.autoRun) return;

    const cellsToEnqueue = Object.values(grid.cells).filter((cell) => {
      if (cell.columnId !== columnId) return false;
      if (emptyOnly && cell.output) return false;
      return true;
    });

    cellsToEnqueue.forEach((cell) => {
      store.updateCell(gridId, cell.id, { 
        status: 'queued', 
        output: '',
        error: undefined,
        queuePosition: store.executionQueue.length + 1,
      });
      store.enqueueCell(cell.id);
    });
  }

  enqueueCellsForRow(gridId: string, rowId: string, emptyOnly: boolean) {
    const store = useGridStore.getState();
    const grid = store.grids.find((g) => g.id === gridId);
    if (!grid) return;

    const sortedColumns = [...grid.columns].sort((a, b) => a.order - b.order);

    sortedColumns.forEach((column) => {
      if (!column.autoRun) return;

      const cell = Object.values(grid.cells).find(
        (c) => c.rowId === rowId && c.columnId === column.id
      );

      if (!cell) return;
      if (emptyOnly && cell.output) return;

      store.updateCell(gridId, cell.id, { 
        status: 'queued', 
        output: '',
        error: undefined,
        queuePosition: store.executionQueue.length + 1,
      });
      store.enqueueCell(cell.id);
    });
  }

  enqueueCellsForNewRows(gridId: string, rowIds: string[]) {
    const store = useGridStore.getState();
    const grid = store.grids.find((g) => g.id === gridId);
    if (!grid) return;

    const sortedColumns = [...grid.columns].sort((a, b) => a.order - b.order);

    rowIds.forEach((rowId) => {
      sortedColumns.forEach((column) => {
        if (!column.autoRun) return;

        const cell = Object.values(grid.cells).find(
          (c) => c.rowId === rowId && c.columnId === column.id
        );

        if (!cell) return;

        store.updateCell(gridId, cell.id, { 
          status: 'queued',
          queuePosition: store.executionQueue.length + 1,
        });
        store.enqueueCell(cell.id);
      });
    });
  }
}

export const cellExecutor = new CellExecutor();
export default cellExecutor;
