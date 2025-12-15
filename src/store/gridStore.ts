import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';
import type { Grid, Column, Row, Cell, Company, Strategy, CellStatus, ScheduleConfig } from '../types';

interface GridState {
  grids: Grid[];
  currentGridId: string | null;
  strategies: Strategy[];
  watchlist: Company[];
  isPaused: boolean;
  executionQueue: string[];
  runningCells: Set<string>;
  maxConcurrency: number;

  setGrids: (grids: Grid[]) => void;
  createGrid: (name?: string) => Grid;
  renameGrid: (gridId: string, name: string) => void;
  deleteGrid: (gridId: string) => void;
  setCurrentGrid: (gridId: string | null) => void;
  getCurrentGrid: () => Grid | null;
  updateGridSchedule: (gridId: string, schedule: ScheduleConfig) => void;

  setStrategies: (strategies: Strategy[]) => void;
  setWatchlist: (watchlist: Company[]) => void;

  addRow: (gridId: string, company: Company) => void;
  addRows: (gridId: string, companies: Company[]) => void;
  removeRow: (gridId: string, rowId: string) => void;
  reorderRows: (gridId: string, rowIds: string[]) => void;

  addColumn: (gridId: string, column: Partial<Column>) => Column;
  updateColumn: (gridId: string, columnId: string, updates: Partial<Column>) => void;
  removeColumn: (gridId: string, columnId: string) => void;
  reorderColumns: (gridId: string, columnIds: string[]) => void;

  getCell: (gridId: string, rowId: string, columnId: string) => Cell | null;
  updateCell: (gridId: string, cellId: string, updates: Partial<Cell>) => void;
  setCellStatus: (gridId: string, cellId: string, status: CellStatus) => void;
  appendCellOutput: (gridId: string, cellId: string, chunk: string) => void;

  togglePause: () => void;
  enqueueCell: (cellId: string) => void;
  dequeueCell: () => string | null;
  addRunningCell: (cellId: string) => void;
  removeRunningCell: (cellId: string) => void;
  cancelCellsForRow: (gridId: string, rowId: string) => void;
  cancelCellsForColumn: (gridId: string, columnId: string) => void;

  recalculateCellsForRow: (gridId: string, rowId: string, emptyOnly: boolean) => void;
  recalculateCellsForColumn: (gridId: string, columnId: string, emptyOnly: boolean) => void;
}

const createDefaultCell = (rowId: string, columnId: string): Cell => ({
  id: uuidv4(),
  rowId,
  columnId,
  status: 'idle',
  output: '',
});

export const useGridStore = create<GridState>((set, get) => ({
  grids: [],
  currentGridId: null,
  strategies: [],
  watchlist: [],
  isPaused: false,
  executionQueue: [],
  runningCells: new Set(),
  maxConcurrency: 5,

  setGrids: (grids) => set({ grids }),

  createGrid: (name) => {
    const state = get();
    const gridNumber = state.grids.length + 1;
    const newGrid: Grid = {
      id: uuidv4(),
      name: name || `grid ${gridNumber}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      rows: [],
      columns: [],
      cells: {},
    };
    set({ grids: [...state.grids, newGrid] });
    return newGrid;
  },

  renameGrid: (gridId, name) => {
    set((state) => ({
      grids: state.grids.map((g) =>
        g.id === gridId ? { ...g, name, updatedAt: new Date().toISOString() } : g
      ),
    }));
  },

  deleteGrid: (gridId) => {
    set((state) => ({
      grids: state.grids.filter((g) => g.id !== gridId),
      currentGridId: state.currentGridId === gridId ? null : state.currentGridId,
    }));
  },

  setCurrentGrid: (gridId) => set({ currentGridId: gridId }),

  getCurrentGrid: () => {
    const state = get();
    return state.grids.find((g) => g.id === state.currentGridId) || null;
  },

  updateGridSchedule: (gridId, schedule) => {
    set((state) => ({
      grids: state.grids.map((g) =>
        g.id === gridId ? { ...g, schedule, updatedAt: new Date().toISOString() } : g
      ),
    }));
  },

  setStrategies: (strategies) => set({ strategies }),
  setWatchlist: (watchlist) => set({ watchlist }),

  addRow: (gridId, company) => {
    set((state) => {
      const grid = state.grids.find((g) => g.id === gridId);
      if (!grid) return state;

      const existingRowIndex = grid.rows.findIndex((r) => r.company.sedol === company.sedol);
      let newRows: Row[];
      const newCells = { ...grid.cells };

      if (existingRowIndex >= 0) {
        const existingRow = grid.rows[existingRowIndex];
        newRows = [
          existingRow,
          ...grid.rows.filter((_, i) => i !== existingRowIndex),
        ].map((r, i) => ({ ...r, order: i }));
      } else {
        const newRow: Row = {
          id: uuidv4(),
          company,
          order: 0,
        };
        newRows = [newRow, ...grid.rows].map((r, i) => ({ ...r, order: i }));

        grid.columns.forEach((col) => {
          const cell = createDefaultCell(newRow.id, col.id);
          newCells[cell.id] = cell;
        });
      }

      return {
        grids: state.grids.map((g) =>
          g.id === gridId
            ? { ...g, rows: newRows, cells: newCells, updatedAt: new Date().toISOString() }
            : g
        ),
      };
    });
  },

  addRows: (gridId, companies) => {
    set((state) => {
      const grid = state.grids.find((g) => g.id === gridId);
      if (!grid) return state;

      const sortedCompanies = [...companies].sort((a, b) =>
        a.short_name.localeCompare(b.short_name)
      );

      let newRows = [...grid.rows];
      const newCells = { ...grid.cells };

      sortedCompanies.forEach((company) => {
        const existingRowIndex = newRows.findIndex((r) => r.company.sedol === company.sedol);
        if (existingRowIndex >= 0) {
          const existingRow = newRows[existingRowIndex];
          newRows = newRows.filter((_, i) => i !== existingRowIndex);
          newRows.unshift(existingRow);
        } else {
          const newRow: Row = {
            id: uuidv4(),
            company,
            order: 0,
          };
          newRows.unshift(newRow);

          grid.columns.forEach((col) => {
            const cell = createDefaultCell(newRow.id, col.id);
            newCells[cell.id] = cell;
          });
        }
      });

      newRows = newRows.map((r, i) => ({ ...r, order: i }));

      return {
        grids: state.grids.map((g) =>
          g.id === gridId
            ? { ...g, rows: newRows, cells: newCells, updatedAt: new Date().toISOString() }
            : g
        ),
      };
    });
  },

  removeRow: (gridId, rowId) => {
    get().cancelCellsForRow(gridId, rowId);
    set((state) => {
      const grid = state.grids.find((g) => g.id === gridId);
      if (!grid) return state;

      const newCells = { ...grid.cells };
      Object.keys(newCells).forEach((cellId) => {
        if (newCells[cellId].rowId === rowId) {
          delete newCells[cellId];
        }
      });

      return {
        grids: state.grids.map((g) =>
          g.id === gridId
            ? {
                ...g,
                rows: g.rows.filter((r) => r.id !== rowId).map((r, i) => ({ ...r, order: i })),
                cells: newCells,
                updatedAt: new Date().toISOString(),
              }
            : g
        ),
      };
    });
  },

  reorderRows: (gridId, rowIds) => {
    set((state) => ({
      grids: state.grids.map((g) => {
        if (g.id !== gridId) return g;
        const rowMap = new Map(g.rows.map((r) => [r.id, r]));
        const newRows = rowIds
          .map((id) => rowMap.get(id))
          .filter((r): r is Row => r !== undefined)
          .map((r, i) => ({ ...r, order: i }));
        return { ...g, rows: newRows, updatedAt: new Date().toISOString() };
      }),
    }));
  },

  addColumn: (gridId, columnData) => {
    const state = get();
    const grid = state.grids.find((g) => g.id === gridId);
    const columnNumber = grid ? grid.columns.length + 1 : 1;

    const newColumn: Column = {
      id: uuidv4(),
      name: columnData.name || `Column ${columnNumber}`,
      isDefaultName: !columnData.name,
      promptSegments: columnData.promptSegments || [],
      tools: columnData.tools || [],
      model: columnData.model || 'gpt-5-nano-low',
      autoRun: columnData.autoRun ?? true,
      order: grid ? grid.columns.length : 0,
    };

    set((state) => {
      const grid = state.grids.find((g) => g.id === gridId);
      if (!grid) return state;

      const newCells = { ...grid.cells };
      grid.rows.forEach((row) => {
        const cell = createDefaultCell(row.id, newColumn.id);
        newCells[cell.id] = cell;
      });

      return {
        grids: state.grids.map((g) =>
          g.id === gridId
            ? {
                ...g,
                columns: [...g.columns, newColumn],
                cells: newCells,
                updatedAt: new Date().toISOString(),
              }
            : g
        ),
      };
    });

    return newColumn;
  },

  updateColumn: (gridId, columnId, updates) => {
    set((state) => ({
      grids: state.grids.map((g) =>
        g.id === gridId
          ? {
              ...g,
              columns: g.columns.map((c) => (c.id === columnId ? { ...c, ...updates } : c)),
              updatedAt: new Date().toISOString(),
            }
          : g
      ),
    }));
  },

  removeColumn: (gridId, columnId) => {
    get().cancelCellsForColumn(gridId, columnId);
    set((state) => {
      const grid = state.grids.find((g) => g.id === gridId);
      if (!grid) return state;

      const newCells = { ...grid.cells };
      Object.keys(newCells).forEach((cellId) => {
        if (newCells[cellId].columnId === columnId) {
          delete newCells[cellId];
        }
      });

      return {
        grids: state.grids.map((g) =>
          g.id === gridId
            ? {
                ...g,
                columns: g.columns.filter((c) => c.id !== columnId).map((c, i) => ({ ...c, order: i })),
                cells: newCells,
                updatedAt: new Date().toISOString(),
              }
            : g
        ),
      };
    });
  },

  reorderColumns: (gridId, columnIds) => {
    set((state) => ({
      grids: state.grids.map((g) => {
        if (g.id !== gridId) return g;
        const colMap = new Map(g.columns.map((c) => [c.id, c]));
        const newColumns = columnIds
          .map((id) => colMap.get(id))
          .filter((c): c is Column => c !== undefined)
          .map((c, i) => ({ ...c, order: i }));
        return { ...g, columns: newColumns, updatedAt: new Date().toISOString() };
      }),
    }));
  },

  getCell: (gridId, rowId, columnId) => {
    const grid = get().grids.find((g) => g.id === gridId);
    if (!grid) return null;
    return Object.values(grid.cells).find(
      (c) => c.rowId === rowId && c.columnId === columnId
    ) || null;
  },

  updateCell: (gridId, cellId, updates) => {
    set((state) => ({
      grids: state.grids.map((g) =>
        g.id === gridId
          ? {
              ...g,
              cells: {
                ...g.cells,
                [cellId]: { ...g.cells[cellId], ...updates },
              },
            }
          : g
      ),
    }));
  },

  setCellStatus: (gridId, cellId, status) => {
    set((state) => ({
      grids: state.grids.map((g) =>
        g.id === gridId
          ? {
              ...g,
              cells: {
                ...g.cells,
                [cellId]: { ...g.cells[cellId], status },
              },
            }
          : g
      ),
    }));
  },

  appendCellOutput: (gridId, cellId, chunk) => {
    set((state) => ({
      grids: state.grids.map((g) =>
        g.id === gridId
          ? {
              ...g,
              cells: {
                ...g.cells,
                [cellId]: {
                  ...g.cells[cellId],
                  output: g.cells[cellId].output + chunk,
                },
              },
            }
          : g
      ),
    }));
  },

  togglePause: () => {
    set((state) => {
      const newIsPaused = !state.isPaused;
      if (newIsPaused) {
        state.runningCells.forEach((cellId) => {
          const grid = state.grids.find((g) => g.cells[cellId]);
          if (grid) {
            const cell = grid.cells[cellId];
            if (cell.abortController) {
              cell.abortController.abort();
            }
          }
        });
      }
      return { isPaused: newIsPaused, runningCells: newIsPaused ? new Set() : state.runningCells };
    });
  },

  enqueueCell: (cellId) => {
    set((state) => ({
      executionQueue: [...state.executionQueue, cellId],
    }));
  },

  dequeueCell: () => {
    const state = get();
    if (state.executionQueue.length === 0) return null;
    const cellId = state.executionQueue[0];
    set({ executionQueue: state.executionQueue.slice(1) });
    return cellId;
  },

  addRunningCell: (cellId) => {
    set((state) => {
      const newRunning = new Set(state.runningCells);
      newRunning.add(cellId);
      return { runningCells: newRunning };
    });
  },

  removeRunningCell: (cellId) => {
    set((state) => {
      const newRunning = new Set(state.runningCells);
      newRunning.delete(cellId);
      return { runningCells: newRunning };
    });
  },

  cancelCellsForRow: (gridId, rowId) => {
    const state = get();
    const grid = state.grids.find((g) => g.id === gridId);
    if (!grid) return;

    const cellsToCancel = Object.values(grid.cells).filter((c) => c.rowId === rowId);
    cellsToCancel.forEach((cell) => {
      if (cell.abortController) {
        cell.abortController.abort();
      }
    });

    set((state) => ({
      executionQueue: state.executionQueue.filter((cellId) => {
        const grid = state.grids.find((g) => g.cells[cellId]);
        return !grid || grid.cells[cellId]?.rowId !== rowId;
      }),
      grids: state.grids.map((g) =>
        g.id === gridId
          ? {
              ...g,
              cells: Object.fromEntries(
                Object.entries(g.cells).map(([id, cell]) => [
                  id,
                  cell.rowId === rowId && (cell.status === 'queued' || cell.status === 'running' || cell.status === 'streaming')
                    ? { ...cell, status: 'cancelled' as CellStatus }
                    : cell,
                ])
              ),
            }
          : g
      ),
    }));
  },

  cancelCellsForColumn: (gridId, columnId) => {
    const state = get();
    const grid = state.grids.find((g) => g.id === gridId);
    if (!grid) return;

    const cellsToCancel = Object.values(grid.cells).filter((c) => c.columnId === columnId);
    cellsToCancel.forEach((cell) => {
      if (cell.abortController) {
        cell.abortController.abort();
      }
    });

    set((state) => ({
      executionQueue: state.executionQueue.filter((cellId) => {
        const grid = state.grids.find((g) => g.cells[cellId]);
        return !grid || grid.cells[cellId]?.columnId !== columnId;
      }),
      grids: state.grids.map((g) =>
        g.id === gridId
          ? {
              ...g,
              cells: Object.fromEntries(
                Object.entries(g.cells).map(([id, cell]) => [
                  id,
                  cell.columnId === columnId && (cell.status === 'queued' || cell.status === 'running' || cell.status === 'streaming')
                    ? { ...cell, status: 'cancelled' as CellStatus }
                    : cell,
                ])
              ),
            }
          : g
      ),
    }));
  },

  recalculateCellsForRow: (gridId, rowId, emptyOnly) => {
    const state = get();
    const grid = state.grids.find((g) => g.id === gridId);
    if (!grid) return;

    const cellsToRecalculate = Object.values(grid.cells).filter((c) => {
      if (c.rowId !== rowId) return false;
      if (emptyOnly && c.output) return false;
      return true;
    });

    cellsToRecalculate.forEach((cell) => {
      state.updateCell(gridId, cell.id, { status: 'idle', output: '', error: undefined });
      state.enqueueCell(cell.id);
    });
  },

  recalculateCellsForColumn: (gridId, columnId, emptyOnly) => {
    const state = get();
    const grid = state.grids.find((g) => g.id === gridId);
    if (!grid) return;

    const cellsToRecalculate = Object.values(grid.cells).filter((c) => {
      if (c.columnId !== columnId) return false;
      if (emptyOnly && c.output) return false;
      return true;
    });

    cellsToRecalculate.forEach((cell) => {
      state.updateCell(gridId, cell.id, { status: 'idle', output: '', error: undefined });
      state.enqueueCell(cell.id);
    });
  },
}));
