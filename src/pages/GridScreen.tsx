import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Play, Pause, Grid3X3 } from 'lucide-react';
import { useGridStore } from '../store/gridStore';
import { Button } from '../components/ui/button';
import { CompanySearch } from '../components/grid/CompanySearch';
import { GridTable } from '../components/grid/GridTable';
import { ColumnConfigModal } from '../components/grid/ColumnConfigModal';
import { CellDetailViewer } from '../components/grid/CellDetailViewer';
import type { Column, Cell } from '../types';

export function GridScreen() {
  const { gridId } = useParams<{ gridId: string }>();
  const navigate = useNavigate();
  const { grids, setCurrentGrid, isPaused, togglePause } = useGridStore();
  const [editingColumn, setEditingColumn] = useState<Column | null>(null);
  const [isCreatingColumn, setIsCreatingColumn] = useState(false);
  const [selectedCell, setSelectedCell] = useState<{ cell: Cell; rowId: string; columnId: string } | null>(null);

  const grid = grids.find((g) => g.id === gridId);

  useEffect(() => {
    if (gridId) {
      setCurrentGrid(gridId);
    }
    return () => {
      setCurrentGrid(null);
    };
  }, [gridId, setCurrentGrid]);

  if (!grid) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="glass rounded-2xl p-8 text-center">
          <h2 className="text-xl font-semibold text-slate-800 mb-4">Grid not found</h2>
          <Button onClick={() => navigate('/')} className="bg-blue-500 hover:bg-blue-600 text-white">
            Back to Library
          </Button>
        </div>
      </div>
    );
  }

  const handleOpenColumnConfig = (column?: Column) => {
    if (column) {
      setEditingColumn(column);
      setIsCreatingColumn(false);
    } else {
      setEditingColumn(null);
      setIsCreatingColumn(true);
    }
  };

  const handleCloseColumnConfig = () => {
    setEditingColumn(null);
    setIsCreatingColumn(false);
  };

  const handleCellClick = (cell: Cell, rowId: string, columnId: string) => {
    setSelectedCell({ cell, rowId, columnId });
  };

  return (
    <div className="min-h-screen flex flex-col">
      <header className="glass-strong sticky top-0 z-40 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate('/')}
              className="hover:bg-slate-100"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center">
                <Grid3X3 className="w-5 h-5 text-slate-600" />
              </div>
              <div>
                <div className="text-xs font-medium text-slate-500 uppercase tracking-wider">GENERATIVE</div>
                <div className="text-xs font-medium text-slate-500 uppercase tracking-wider">GRID APP</div>
              </div>
            </div>
            <div className="ml-4">
              <CompanySearch gridId={grid.id} />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-slate-600">
              {isPaused ? 'Grid Paused' : 'Grid Enabled'}
            </span>
            <Button
              variant={isPaused ? 'default' : 'outline'}
              onClick={togglePause}
              className={isPaused ? 'bg-blue-500 hover:bg-blue-600 text-white' : ''}
            >
              {isPaused ? (
                <>
                  <Play className="w-4 h-4 mr-2" />
                  Resume
                </>
              ) : (
                <>
                  <Pause className="w-4 h-4 mr-2" />
                  Pause
                </>
              )}
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 p-6 overflow-hidden">
        <GridTable
          grid={grid}
          onAddColumn={() => handleOpenColumnConfig()}
          onEditColumn={handleOpenColumnConfig}
          onCellClick={handleCellClick}
        />
      </main>

      {(editingColumn || isCreatingColumn) && (
        <ColumnConfigModal
          gridId={grid.id}
          column={editingColumn}
          existingColumns={grid.columns}
          onClose={handleCloseColumnConfig}
        />
      )}

      {selectedCell && (
        <CellDetailViewer
          gridId={grid.id}
          cell={selectedCell.cell}
          rowId={selectedCell.rowId}
          columnId={selectedCell.columnId}
          onClose={() => setSelectedCell(null)}
        />
      )}
    </div>
  );
}
