import { useState } from 'react';
import { X, Copy, Check } from 'lucide-react';
import { useGridStore } from '../../store/gridStore';
import { Button } from '../ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import type { Cell } from '../../types';

interface CellDetailViewerProps {
  gridId: string;
  cell: Cell;
  rowId: string;
  columnId: string;
  onClose: () => void;
}

export function CellDetailViewer({ gridId, cell, rowId, columnId, onClose }: CellDetailViewerProps) {
  const { grids } = useGridStore();
  const [copiedOutput, setCopiedOutput] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const grid = grids.find((g) => g.id === gridId);
  const currentCell = grid?.cells[cell.id] || cell;
  const column = grid?.columns.find((c) => c.id === columnId);
  const row = grid?.rows.find((r) => r.id === rowId);

  const handleCopyOutput = async () => {
    await navigator.clipboard.writeText(currentCell.output || '');
    setCopiedOutput(true);
    setTimeout(() => setCopiedOutput(false), 2000);
  };

  const handleCopyPrompt = async () => {
    await navigator.clipboard.writeText(currentCell.renderedPrompt || '');
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 2000);
  };

  const formatCost = (cost: number): string => {
    return `$${cost.toFixed(4)}`;
  };

  const formatDateTime = (dateTime: string): string => {
    return new Date(dateTime).toLocaleString();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div 
        className="absolute inset-0 bg-black/20 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative glass-dropdown rounded-2xl w-full max-w-4xl h-[90vh] flex flex-col modal-enter">
        <div className="flex items-center justify-between p-6 border-b border-white/20">
          <div>
            <h2 className="text-xl font-semibold text-slate-800">
              {column?.name || 'Cell'} - {row?.company.short_name || 'Company'}
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              {currentCell.status === 'streaming' ? 'Streaming...' : 
               currentCell.status === 'running' ? 'Running...' :
               currentCell.status === 'complete' ? 'Complete' :
               currentCell.status === 'error' ? 'Error' :
               currentCell.status}
            </p>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="w-5 h-5" />
          </Button>
        </div>

        <Tabs defaultValue="output" className="flex-1 flex flex-col overflow-hidden">
          <TabsList className="mx-6 mt-4 w-fit">
            <TabsTrigger value="output">Output</TabsTrigger>
            <TabsTrigger value="prompt">Rendered Input Prompt</TabsTrigger>
            <TabsTrigger value="metadata">Metadata</TabsTrigger>
            <TabsTrigger value="calllog">Call Log</TabsTrigger>
          </TabsList>

          <div className="flex-1 overflow-auto p-6">
            <TabsContent value="output" className="mt-0 h-full">
              <div className="relative h-full">
                <div className="absolute top-2 right-2 z-10">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleCopyOutput}
                    className="bg-white/80"
                  >
                    {copiedOutput ? (
                      <>
                        <Check className="w-4 h-4 mr-1" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4 mr-1" />
                        Copy
                      </>
                    )}
                  </Button>
                </div>
                <div className="glass rounded-xl p-4 h-full overflow-auto">
                  {currentCell.status === 'error' ? (
                    <div className="text-red-600">
                      <p className="font-medium mb-2">Error</p>
                      <p className="text-sm">{currentCell.error}</p>
                    </div>
                  ) : currentCell.output ? (
                    <div className="prose prose-slate max-w-none">
                      <pre className="whitespace-pre-wrap text-sm text-slate-700 font-sans">
                        {currentCell.output}
                      </pre>
                    </div>
                  ) : (
                    <div className="flex items-center justify-center h-full text-slate-400">
                      {currentCell.status === 'streaming' || currentCell.status === 'running' ? (
                        <div className="flex items-center gap-2">
                          <div className="ring-spinner" />
                          <span>Generating...</span>
                        </div>
                      ) : (
                        <span>No output yet</span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="prompt" className="mt-0 h-full">
              <div className="relative h-full">
                <div className="absolute top-2 right-2 z-10">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleCopyPrompt}
                    className="bg-white/80"
                  >
                    {copiedPrompt ? (
                      <>
                        <Check className="w-4 h-4 mr-1" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4 mr-1" />
                        Copy
                      </>
                    )}
                  </Button>
                </div>
                <div className="glass rounded-xl p-4 h-full overflow-auto">
                  {currentCell.renderedPrompt ? (
                    <pre className="whitespace-pre-wrap text-sm text-slate-700 font-mono">
                      {currentCell.renderedPrompt}
                    </pre>
                  ) : (
                    <div className="flex items-center justify-center h-full text-slate-400">
                      <span>Prompt not yet rendered</span>
                    </div>
                  )}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="metadata" className="mt-0 h-full">
              <div className="glass rounded-xl p-6 h-full overflow-auto">
                {currentCell.metadata ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">
                          Model
                        </p>
                        <p className="text-slate-700">{currentCell.metadata.model}</p>
                      </div>
                      <div>
                        <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">
                          Date/Time
                        </p>
                        <p className="text-slate-700">{formatDateTime(currentCell.metadata.dateTime)}</p>
                      </div>
                      <div>
                        <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">
                          Tokens In
                        </p>
                        <p className="text-slate-700">{currentCell.metadata.tokensIn.toLocaleString()}</p>
                      </div>
                      <div>
                        <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">
                          Tokens Out
                        </p>
                        <p className="text-slate-700">{currentCell.metadata.tokensOut.toLocaleString()}</p>
                      </div>
                      <div>
                        <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">
                          Cost
                        </p>
                        <p className="text-slate-700">{formatCost(currentCell.metadata.cost)}</p>
                      </div>
                      <div>
                        <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">
                          Execution Count
                        </p>
                        <p className="text-slate-700">{currentCell.metadata.executionCount}</p>
                      </div>
                    </div>
                    {currentCell.metadata.toolsUsed.length > 0 && (
                      <div>
                        <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">
                          Tools Used
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {currentCell.metadata.toolsUsed.map((tool, i) => (
                            <span
                              key={i}
                              className="px-2 py-1 rounded-full bg-slate-100 text-slate-700 text-sm"
                            >
                              {tool}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center justify-center h-full text-slate-400">
                    <span>No metadata available</span>
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="calllog" className="mt-0 h-full">
              <div className="glass rounded-xl p-4 h-full overflow-auto">
                {currentCell.callLog ? (
                  <div className="space-y-6">
                    <div>
                      <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">
                        Request
                      </p>
                      <div className="bg-slate-50 rounded-lg p-4">
                        <p className="text-sm text-slate-600 mb-2">
                          <span className="font-medium">{currentCell.callLog.request.method}</span>{' '}
                          {currentCell.callLog.request.url}
                        </p>
                        <pre className="text-xs text-slate-600 overflow-auto max-h-60">
                          {JSON.stringify(currentCell.callLog.request.body, null, 2)}
                        </pre>
                      </div>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">
                        Response (Status: {currentCell.callLog.response.status})
                      </p>
                      <div className="bg-slate-50 rounded-lg p-4">
                        <pre className="text-xs text-slate-600 overflow-auto max-h-60">
                          {JSON.stringify(currentCell.callLog.response.body, null, 2)}
                        </pre>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-center h-full text-slate-400">
                    <span>No call log available</span>
                  </div>
                )}
              </div>
            </TabsContent>
          </div>
        </Tabs>
      </div>
    </div>
  );
}
