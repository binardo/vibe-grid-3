import { useState } from 'react';
import { X, Plus, Globe, FileText, Mic, FileUp, Briefcase } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { useGridStore } from '../../store/gridStore';
import { openaiService } from '../../services/openai';
import { cellExecutor } from '../../services/cellExecutor';
import { Button } from '../ui/button';
import { Switch } from '../ui/switch';
import { Label } from '../ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { PromptEditor } from './PromptEditor';
import type { Column, PromptSegment, Tool, ToolType, ModelId, ModelOption } from '../../types';

interface ColumnConfigModalProps {
  gridId: string;
  column: Column | null;
  existingColumns: Column[];
  onClose: () => void;
}

const modelOptions: ModelOption[] = [
  { id: 'gpt-5-nano-minimal', label: 'gpt-5-nano (minimal)', family: 'gpt-5-nano', effort: 'minimal' },
  { id: 'gpt-5-nano-low', label: 'gpt-5-nano (low)', family: 'gpt-5-nano', effort: 'low' },
  { id: 'gpt-5-nano-medium', label: 'gpt-5-nano (medium)', family: 'gpt-5-nano', effort: 'medium' },
  { id: 'gpt-5-nano-high', label: 'gpt-5-nano (high)', family: 'gpt-5-nano', effort: 'high' },
  { id: 'gpt-5-mini-minimal', label: 'gpt-5-mini (minimal)', family: 'gpt-5-mini', effort: 'minimal' },
  { id: 'gpt-5-mini-low', label: 'gpt-5-mini (low)', family: 'gpt-5-mini', effort: 'low' },
  { id: 'gpt-5-mini-medium', label: 'gpt-5-mini (medium)', family: 'gpt-5-mini', effort: 'medium' },
  { id: 'gpt-5-mini-high', label: 'gpt-5-mini (high)', family: 'gpt-5-mini', effort: 'high' },
  { id: 'gpt-5.2-minimal', label: 'gpt-5.2 (minimal)', family: 'gpt-5.2', effort: 'minimal' },
  { id: 'gpt-5.2-low', label: 'gpt-5.2 (low)', family: 'gpt-5.2', effort: 'low' },
  { id: 'gpt-5.2-medium', label: 'gpt-5.2 (medium)', family: 'gpt-5.2', effort: 'medium' },
  { id: 'gpt-5.2-high', label: 'gpt-5.2 (high)', family: 'gpt-5.2', effort: 'high' },
  { id: 'o4-mini-deep-research', label: 'o4-mini-deep-research', family: 'o4-mini', effort: 'deep-research' },
];

const toolTypes: { type: ToolType; label: string; icon: typeof Globe }[] = [
  { type: 'web_search', label: 'Web search', icon: Globe },
  { type: 'latest_filing', label: 'Latest filing', icon: FileText },
  { type: 'latest_earnings_call', label: 'Latest earnings call', icon: Mic },
  { type: 'latest_broker_reports', label: 'Latest broker reports', icon: Briefcase },
  { type: 'file_upload', label: 'Upload a file', icon: FileUp },
];

export function ColumnConfigModal({ gridId, column, existingColumns, onClose }: ColumnConfigModalProps) {
  const { addColumn, updateColumn, grids } = useGridStore();
  const [name, setName] = useState(column?.name || '');
  const [isDefaultName, setIsDefaultName] = useState(column?.isDefaultName ?? true);
  const [promptSegments, setPromptSegments] = useState<PromptSegment[]>(
    column?.promptSegments || []
  );
  const [tools, setTools] = useState<Tool[]>(column?.tools || []);
  const [model, setModel] = useState<ModelId>(column?.model || 'gpt-5-nano-low');
  const [autoRun, setAutoRun] = useState(column?.autoRun ?? true);
  const [isGeneratingName, setIsGeneratingName] = useState(false);

  const priorColumns = existingColumns.filter((c) => {
    if (column) {
      return c.order < column.order;
    }
    return true;
  });

  const handleSave = async () => {
    let finalName = name.trim();
    
    if (!finalName && isDefaultName && promptSegments.length > 0) {
      setIsGeneratingName(true);
      try {
        const promptText = promptSegments
          .map((s) => (s.type === 'text' ? s.content : `[${s.token?.label}]`))
          .join('');
        finalName = await openaiService.generateColumnName(promptText);
      } catch {
        finalName = `Column ${existingColumns.length + 1}`;
      } finally {
        setIsGeneratingName(false);
      }
    }

    if (!finalName) {
      finalName = `Column ${existingColumns.length + 1}`;
    }

    if (column) {
      updateColumn(gridId, column.id, {
        name: finalName,
        isDefaultName: !name.trim(),
        promptSegments,
        tools,
        model,
        autoRun,
      });

      if (autoRun) {
        cellExecutor.enqueueCellsForColumn(gridId, column.id, true);
      }
    } else {
      const newColumn = addColumn(gridId, {
        name: finalName,
        isDefaultName: !name.trim(),
        promptSegments,
        tools,
        model,
        autoRun,
      });

      if (autoRun) {
        const grid = grids.find((g) => g.id === gridId);
        if (grid) {
          cellExecutor.enqueueCellsForColumn(gridId, newColumn.id, false);
        }
      }
    }

    onClose();
  };

  const addTool = (type: ToolType) => {
    const toolDef = toolTypes.find((t) => t.type === type);
    if (!toolDef) return;

    const newTool: Tool = {
      id: uuidv4(),
      type,
      label: toolDef.label,
    };
    setTools([...tools, newTool]);
  };

  const removeTool = (toolId: string) => {
    setTools(tools.filter((t) => t.id !== toolId));
  };

  const getToolIcon = (type: ToolType) => {
    const toolDef = toolTypes.find((t) => t.type === type);
    if (!toolDef) return Globe;
    return toolDef.icon;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div 
        className="absolute inset-0 bg-black/20 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative glass-dropdown rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-auto modal-enter">
        <div className="sticky top-0 glass-strong p-6 border-b border-white/20 z-10">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-slate-800">
              {column ? 'Edit Prompt: Column' : 'New Prompt Column'}
            </h2>
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="w-5 h-5" />
            </Button>
          </div>
        </div>

        <div className="p-6 space-y-6">
          <div>
            <Label className="text-slate-700 mb-2 block">Name: (optional)</Label>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setIsDefaultName(!e.target.value.trim());
              }}
              placeholder="Auto-generated if left blank"
              className="w-full px-4 py-2.5 rounded-xl glass border border-white/40 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all text-slate-700 placeholder:text-slate-400"
            />
          </div>

          <div>
            <Label className="text-slate-700 mb-2 block">Prompt</Label>
            <PromptEditor
              segments={promptSegments}
              onChange={setPromptSegments}
              priorColumns={priorColumns}
            />
          </div>

          <div>
            <Label className="text-slate-700 mb-2 block">Tools</Label>
            <div className="flex flex-wrap gap-2 mb-3">
              {tools.map((tool) => {
                const Icon = getToolIcon(tool.type);
                return (
                  <div
                    key={tool.id}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 text-slate-700 text-sm"
                  >
                    <Icon className="w-4 h-4" />
                    <span>{tool.label}</span>
                    <button
                      onClick={() => removeTool(tool.id)}
                      className="ml-1 text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                );
              })}
              <Select onValueChange={(value) => addTool(value as ToolType)}>
                <SelectTrigger className="w-auto px-3 py-1.5 h-auto rounded-full bg-slate-50 border-slate-200">
                  <Plus className="w-4 h-4 mr-1" />
                  <span className="text-sm">Add Tool</span>
                </SelectTrigger>
                <SelectContent className="glass-dropdown">
                  {toolTypes.map((tool) => {
                    const Icon = tool.icon;
                    return (
                      <SelectItem key={tool.type} value={tool.type}>
                        <div className="flex items-center gap-2">
                          <Icon className="w-4 h-4" />
                          <span>{tool.label}</span>
                        </div>
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex items-center gap-6">
            <div className="flex-1">
              <Label className="text-slate-700 mb-2 block">Model</Label>
              <Select value={model} onValueChange={(value) => setModel(value as ModelId)}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="glass-dropdown max-h-60">
                  {modelOptions.map((option) => (
                    <SelectItem key={option.id} value={option.id}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-3 pt-6">
              <Switch
                id="auto-run"
                checked={autoRun}
                onCheckedChange={setAutoRun}
              />
              <Label htmlFor="auto-run" className="text-slate-700">
                Auto-run
              </Label>
            </div>
          </div>
        </div>

        <div className="sticky bottom-0 glass-strong p-6 border-t border-white/20">
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={isGeneratingName}
              className="bg-blue-500 hover:bg-blue-600 text-white btn-glow"
            >
              {isGeneratingName ? (
                <>
                  <div className="ring-spinner-sm mr-2" />
                  Generating name...
                </>
              ) : (
                'Save Configuration'
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
