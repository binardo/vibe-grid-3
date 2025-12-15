import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, MoreHorizontal, Grid3X3 } from 'lucide-react';
import { useGridStore } from '../store/gridStore';
import { Button } from '../components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../components/ui/dropdown-menu';
import { ScheduleModal } from '../components/grid/ScheduleModal';
import type { Grid } from '../types';

export function GridLibrary() {
  const navigate = useNavigate();
  const { grids, createGrid, deleteGrid, renameGrid } = useGridStore();
  const [editingGridId, setEditingGridId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [scheduleModalGrid, setScheduleModalGrid] = useState<Grid | null>(null);

  const handleCreateGrid = () => {
    const newGrid = createGrid();
    navigate(`/grid/${newGrid.id}`);
  };

  const handleOpenGrid = (gridId: string) => {
    navigate(`/grid/${gridId}`);
  };

  const handleStartRename = (grid: Grid) => {
    setEditingGridId(grid.id);
    setEditingName(grid.name);
  };

  const handleSaveRename = () => {
    if (editingGridId && editingName.trim()) {
      renameGrid(editingGridId, editingName.trim());
    }
    setEditingGridId(null);
    setEditingName('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSaveRename();
    } else if (e.key === 'Escape') {
      setEditingGridId(null);
      setEditingName('');
    }
  };

  const getScheduleDescription = (grid: Grid): string | null => {
    if (!grid.schedule?.enabled) return null;
    
    if (grid.schedule.triggerType === 'time') {
      return `Scheduled: ${grid.schedule.recurrence || 'Daily'} regeneration`;
    }
    
    const triggers = grid.schedule.triggers || [];
    if (triggers.length > 0) {
      const triggerNames = triggers.map(t => {
        if (t === 'new_filing') return 'new filing';
        if (t === 'new_earnings_call') return 'new earnings call';
        return t;
      });
      return `Hint: ${triggerNames.join(', ')}`;
    }
    
    return null;
  };

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-4xl mx-auto">
        <div className="glass rounded-2xl p-8">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center">
                <Grid3X3 className="w-6 h-6 text-slate-600" />
              </div>
              <div>
                <div className="text-xs font-medium text-slate-500 uppercase tracking-wider">GENERATIVE</div>
                <div className="text-xs font-medium text-slate-500 uppercase tracking-wider">GRID</div>
              </div>
              <h1 className="text-2xl font-semibold text-slate-800 ml-4">
                Generative Grid Library
              </h1>
            </div>
            <Button
              onClick={handleCreateGrid}
              className="bg-blue-500 hover:bg-blue-600 text-white btn-glow hover-lift"
            >
              <Plus className="w-4 h-4 mr-2" />
              New Grid
            </Button>
          </div>

          <div className="space-y-3">
            {grids.length === 0 ? (
              <div className="text-center py-16">
                <div className="w-24 h-24 mx-auto mb-6 rounded-2xl bg-slate-50 flex items-center justify-center">
                  <Grid3X3 className="w-12 h-12 text-slate-300" />
                </div>
                <h3 className="text-lg font-medium text-slate-600 mb-2">No grids yet</h3>
                <p className="text-slate-500 mb-6">Create your first generative grid to get started</p>
                <Button
                  onClick={handleCreateGrid}
                  className="bg-blue-500 hover:bg-blue-600 text-white btn-glow"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Create Grid
                </Button>
              </div>
            ) : (
              grids.map((grid) => (
                <div
                  key={grid.id}
                  className="group glass rounded-xl p-4 hover:scale-[1.01] transition-all duration-200 cursor-pointer"
                  onClick={() => handleOpenGrid(grid.id)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      {editingGridId === grid.id ? (
                        <input
                          type="text"
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          onBlur={handleSaveRename}
                          onKeyDown={handleKeyDown}
                          onClick={(e) => e.stopPropagation()}
                          className="text-lg font-medium text-slate-800 bg-transparent border-b-2 border-blue-500 outline-none w-full"
                          autoFocus
                        />
                      ) : (
                        <h3 className="text-lg font-medium text-slate-800">{grid.name}</h3>
                      )}
                      {getScheduleDescription(grid) && (
                        <p className="text-sm text-slate-500 mt-1">
                          {getScheduleDescription(grid)}
                        </p>
                      )}
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <MoreHorizontal className="w-5 h-5 text-slate-500" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="glass-dropdown">
                        <DropdownMenuItem onClick={() => handleOpenGrid(grid.id)}>
                          Open
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={(e) => {
                            e.stopPropagation();
                            setScheduleModalGrid(grid);
                          }}
                        >
                          Schedule
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={(e) => {
                            e.stopPropagation();
                            handleStartRename(grid);
                          }}
                        >
                          Rename
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteGrid(grid.id);
                          }}
                          className="text-red-600"
                        >
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {scheduleModalGrid && (
        <ScheduleModal
          grid={scheduleModalGrid}
          onClose={() => setScheduleModalGrid(null)}
        />
      )}
    </div>
  );
}
