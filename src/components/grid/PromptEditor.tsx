import { useRef } from 'react';
import { Plus, X } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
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
  horizontalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '../ui/dropdown-menu';
import type { PromptSegment, DynamicToken, DynamicTokenType, Column } from '../../types';

interface PromptEditorProps {
  segments: PromptSegment[];
  onChange: (segments: PromptSegment[]) => void;
  priorColumns: Column[];
}

interface SortablePillProps {
  segment: PromptSegment;
  onRemove: () => void;
}

function SortablePill({ segment, onRemove }: SortablePillProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: segment.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  if (segment.type !== 'token' || !segment.token) return null;

  return (
    <span
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={`inline-flex items-center gap-1 px-2 py-0.5 mx-0.5 rounded bg-blue-100 text-blue-700 text-sm cursor-grab active:cursor-grabbing ${
        isDragging ? 'pill-dragging' : ''
      }`}
    >
      <span>{segment.token.label}</span>
      <button
        onClick={(e) => {
          e.stopPropagation();
          onRemove();
        }}
        className="ml-1 text-blue-500 hover:text-blue-700"
      >
        <X className="w-3 h-3" />
      </button>
    </span>
  );
}

const dynamicTokenOptions: { type: DynamicTokenType; label: string }[] = [
  { type: 'company_name', label: 'Company Name' },
  { type: 'sedol', label: 'SEDOL' },
  { type: 'current_date', label: 'Current date' },
  { type: 'current_time', label: 'Current time' },
  { type: 'forward_looking_hypothesis', label: 'Forward Looking Hypothesis' },
  { type: 'company_fundamentals', label: 'Company fundamentals' },
  { type: 'latest_earnings_call', label: 'Latest earnings call' },
  { type: 'latest_earnings_call_date', label: 'Latest earnings call date' },
  { type: 'latest_filing_date', label: 'Latest filing date' },
  { type: 'latest_filing_summary', label: 'Latest filing summary' },
  { type: 'latest_broker_reports', label: 'Latest broker reports' },
];

export function PromptEditor({ segments, onChange, priorColumns }: PromptEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const insertToken = (tokenType: DynamicTokenType, columnId?: string, columnName?: string) => {
    const tokenDef = dynamicTokenOptions.find((t) => t.type === tokenType);
    const label = tokenType === 'cell_output' && columnName
      ? `Cell output of ${columnName}`
      : tokenDef?.label || tokenType;

    const newToken: DynamicToken = {
      id: uuidv4(),
      type: tokenType,
      label,
      columnId,
      columnName,
    };

    const newSegment: PromptSegment = {
      id: uuidv4(),
      type: 'token',
      token: newToken,
    };

    onChange([...segments, newSegment]);
  };

  const removeSegment = (segmentId: string) => {
    onChange(segments.filter((s) => s.id !== segmentId));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = segments.findIndex((s) => s.id === active.id);
      const newIndex = segments.findIndex((s) => s.id === over.id);
      onChange(arrayMove(segments, oldIndex, newIndex));
    }
  };

  const tokenSegments = segments.filter((s) => s.type === 'token');
  const textContent = segments
    .filter((s) => s.type === 'text')
    .map((s) => s.content)
    .join('');

  return (
    <div className="space-y-3">
      <div
        ref={containerRef}
        className="relative min-h-40 p-4 rounded-xl glass border border-white/40 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20 transition-all"
      >
        <textarea
          ref={textareaRef}
          value={textContent}
          onChange={(e) => {
            const newSegments = segments.filter((s) => s.type === 'token');
            const textSegment: PromptSegment = {
              id: segments.find((s) => s.type === 'text')?.id || uuidv4(),
              type: 'text',
              content: e.target.value,
            };
            onChange([textSegment, ...newSegments]);
          }}
          placeholder="Enter your prompt here..."
          className="w-full min-h-32 bg-transparent outline-none resize-none text-slate-700 placeholder:text-slate-400"
        />

        {tokenSegments.length > 0 && (
          <div className="mt-3 pt-3 border-t border-slate-200">
            <p className="text-xs text-slate-500 mb-2">Dynamic tokens (drag to reorder):</p>
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={tokenSegments.map((s) => s.id)}
                strategy={horizontalListSortingStrategy}
              >
                <div className="flex flex-wrap gap-2">
                  {tokenSegments.map((segment) => (
                    <SortablePill
                      key={segment.id}
                      segment={segment}
                      onRemove={() => removeSegment(segment.id)}
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          </div>
        )}
      </div>

      <div className="flex justify-end">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex items-center gap-2 px-3 py-2 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 transition-colors text-sm font-medium">
              <Plus className="w-4 h-4" />
              Insert Dynamic Content
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="glass-dropdown w-64 max-h-80 overflow-auto">
            {dynamicTokenOptions.map((option) => (
              <DropdownMenuItem
                key={option.type}
                onClick={() => insertToken(option.type)}
              >
                {option.label}
              </DropdownMenuItem>
            ))}
            
            {priorColumns.length > 0 && (
              <>
                <DropdownMenuSeparator />
                <div className="px-2 py-1.5 text-xs font-medium text-slate-500">
                  Cell outputs from prior columns
                </div>
                {priorColumns.map((col) => (
                  <DropdownMenuItem
                    key={col.id}
                    onClick={() => insertToken('cell_output', col.id, col.name)}
                  >
                    Cell output of {col.name}
                  </DropdownMenuItem>
                ))}
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
