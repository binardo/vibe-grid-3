import { useState } from 'react';
import { Plus, MoreHorizontal, Info, GripVertical, Clock, Link2 } from 'lucide-react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useGridStore } from '../../store/gridStore';
import { Button } from '../ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '../ui/tooltip';
import { cellExecutor } from '../../services/cellExecutor';
import type { Grid, Column, Cell, Row } from '../../types';

interface GridTableProps {
  grid: Grid;
  onAddColumn: () => void;
  onEditColumn: (column: Column) => void;
  onCellClick: (cell: Cell, rowId: string, columnId: string) => void;
}

interface SortableRowProps {
  row: Row;
  grid: Grid;
  columns: Column[];
  onCellClick: (cell: Cell, rowId: string, columnId: string) => void;
}

function SortableRow({ row, grid, columns, onCellClick }: SortableRowProps) {
  const { removeRow, recalculateCellsForRow } = useGridStore();
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: row.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const getCell = (columnId: string): Cell | null => {
    return Object.values(grid.cells).find(
      (c) => c.rowId === row.id && c.columnId === columnId
    ) || null;
  };

  const getCellStatusDisplay = (cell: Cell | null) => {
    if (!cell) return null;

    switch (cell.status) {
      case 'queued':
        return (
          <div className="flex flex-col items-center justify-center h-full text-slate-500">
            <Clock className="w-5 h-5 mb-1" />
            <span className="text-xs">Queued{cell.queuePosition ? ` (Pos: ${cell.queuePosition})` : ''}</span>
          </div>
        );
      case 'running':
      case 'streaming':
        return (
          <div className={`h-full ${cell.status === 'streaming' ? 'cell-streaming' : ''}`}>
            {cell.output ? (
              <div className="relative h-full">
                <p className="text-sm text-slate-700 line-clamp-3">{cell.output}</p>
                <div className="absolute bottom-1 right-1">
                  <div className="ring-spinner-sm" />
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center h-full">
                <div className="ring-spinner" />
              </div>
            )}
          </div>
        );
      case 'complete':
        return (
          <p className="text-sm text-slate-700 line-clamp-3">
            {cell.output || 'No output'}
          </p>
        );
      case 'error':
        return (
          <div className="text-sm text-red-600">
            <p className="font-medium">Error</p>
            <p className="text-xs line-clamp-2">{cell.error}</p>
          </div>
        );
      case 'cancelled':
        return (
          <p className="text-sm text-slate-400 italic">Cancelled</p>
        );
      default:
        return (
          <div className="flex items-center justify-center h-full text-slate-400">
            <Link2 className="w-5 h-5 mr-1" />
            <span className="text-xs">Waiting dependency</span>
          </div>
        );
    }
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex row-enter"
    >
      <div className="w-48 min-w-48 flex-shrink-0 glass-strong sticky left-0 z-10 p-4 border-r border-white/20 flex items-center justify-between">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <span className="font-medium text-slate-800 truncate">{row.company.short_name}</span>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <button className="text-slate-400 hover:text-slate-600 flex-shrink-0">
                  <Info className="w-4 h-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent className="glass-dropdown">
                <div className="text-sm">
                  <p className="font-medium">{row.company.company_name}</p>
                  <p className="text-slate-500">SEDOL: {row.company.sedol}</p>
                  {row.company.sector && <p className="text-slate-500">Sector: {row.company.sector}</p>}
                  {row.company.country && <p className="text-slate-500">Country: {row.company.country}</p>}
                </div>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              {...attributes}
              {...listeners}
              className="p-1 rounded hover:bg-slate-100 cursor-grab active:cursor-grabbing"
            >
              <GripVertical className="w-4 h-4 text-slate-400" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="glass-dropdown">
            <DropdownMenuItem onClick={() => recalculateCellsForRow(grid.id, row.id, false)}>
              Recalculate cells
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => recalculateCellsForRow(grid.id, row.id, true)}>
              Recalculate empty cells
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => removeRow(grid.id, row.id)}
              className="text-red-600"
            >
              Delete company
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {columns.map((column) => {
        const cell = getCell(column.id);
        return (
          <div
            key={column.id}
            onClick={() => cell && onCellClick(cell, row.id, column.id)}
            className="w-56 min-w-56 flex-shrink-0 p-4 border-r border-white/20 cursor-pointer hover:bg-white/30 transition-colors h-28 overflow-hidden"
          >
            {getCellStatusDisplay(cell)}
          </div>
        );
      })}

      <div className="w-56 min-w-56 flex-shrink-0 p-4" />
    </div>
  );
}

export function GridTable({ grid, onAddColumn, onEditColumn, onCellClick }: GridTableProps) {
  const { reorderRows, removeColumn } = useGridStore();
  const [showAggregation, setShowAggregation] = useState<Record<string, boolean>>({});

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const sortedColumns = [...grid.columns].sort((a, b) => a.order - b.order);
  const sortedRows = [...grid.rows].sort((a, b) => a.order - b.order);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = sortedRows.findIndex((r) => r.id === active.id);
      const newIndex = sortedRows.findIndex((r) => r.id === over.id);
      const newOrder = arrayMove(sortedRows, oldIndex, newIndex);
      reorderRows(grid.id, newOrder.map((r) => r.id));
    }
  };

  const toggleAggregation = (columnId: string) => {
    setShowAggregation((prev) => ({
      ...prev,
      [columnId]: !prev[columnId],
    }));
  };

  return (
    <div className="glass rounded-2xl overflow-hidden h-full flex flex-col">
      <div className="flex-1 overflow-auto">
        <div className="min-w-max">
          <div className="flex glass-strong sticky top-0 z-20 border-b border-white/20">
            <div className="w-48 min-w-48 flex-shrink-0 p-4 border-r border-white/20 sticky left-0 z-30 glass-strong">
              <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                Company
              </span>
            </div>

            {sortedColumns.map((column) => (
              <div
                key={column.id}
                className="w-56 min-w-56 flex-shrink-0 p-4 border-r border-white/20"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-500 uppercase tracking-wider truncate">
                    {column.name}
                  </span>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-6 w-6">
                        <MoreHorizontal className="w-4 h-4 text-slate-400" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="glass-dropdown">
                      <DropdownMenuItem onClick={() => {
                        cellExecutor.enqueueCellsForColumn(grid.id, column.id, false);
                      }}>
                        Calculate all cells
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => {
                        cellExecutor.enqueueCellsForColumn(grid.id, column.id, true);
                      }}>
                        Calculate empty cells
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => onEditColumn(column)}>
                        Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => removeColumn(grid.id, column.id)}
                        className="text-red-600"
                      >
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            ))}

            <div className="w-56 min-w-56 flex-shrink-0 p-4 flex items-center justify-center">
              <Button
                variant="ghost"
                size="icon"
                onClick={onAddColumn}
                className="hover:bg-white/50"
              >
                <Plus className="w-5 h-5 text-slate-500" />
              </Button>
            </div>
          </div>

          {sortedRows.length === 0 ? (
            <div className="p-16 text-center">
              <p className="text-slate-500">
                No companies added yet. Use the search bar to add companies, strategies, or watchlists.
              </p>
            </div>
          ) : (
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={sortedRows.map((r) => r.id)}
                strategy={verticalListSortingStrategy}
              >
                {sortedRows.map((row) => (
                  <SortableRow
                    key={row.id}
                    row={row}
                    grid={grid}
                    columns={sortedColumns}
                    onCellClick={onCellClick}
                  />
                ))}
              </SortableContext>
            </DndContext>
          )}

          {sortedRows.length > 0 && (
            <div className="flex border-t border-white/20">
              <div className="w-48 min-w-48 flex-shrink-0 p-4 border-r border-white/20 sticky left-0 z-10 glass" />
              {sortedColumns.map((column) => (
                <div
                  key={column.id}
                  className="w-56 min-w-56 flex-shrink-0 p-4 border-r border-white/20"
                >
                  {showAggregation[column.id] ? (
                    <div className="text-sm text-slate-600">
                      {column.aggregationOutput || (
                        <span className="text-slate-400 italic">
                          {column.aggregationStatus === 'running' ? 'Calculating...' : 'No aggregation output'}
                        </span>
                      )}
                    </div>
                  ) : (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => toggleAggregation(column.id)}
                      className="w-full text-slate-500 hover:text-slate-700"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Add Aggregation Prompt
                    </Button>
                  )}
                </div>
              ))}
              <div className="w-56 min-w-56 flex-shrink-0 p-4" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
