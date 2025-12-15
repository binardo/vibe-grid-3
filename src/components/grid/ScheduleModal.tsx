import { useState } from 'react';
import { X, Clock, FileText, Mic } from 'lucide-react';
import { useGridStore } from '../../store/gridStore';
import { Button } from '../ui/button';
import { Switch } from '../ui/switch';
import { Label } from '../ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import type { Grid, ScheduleConfig, ScheduleTriggerType } from '../../types';

interface ScheduleModalProps {
  grid: Grid;
  onClose: () => void;
}

export function ScheduleModal({ grid, onClose }: ScheduleModalProps) {
  const { updateGridSchedule } = useGridStore();
  const [config, setConfig] = useState<ScheduleConfig>(
    grid.schedule || {
      enabled: false,
      triggerType: 'time',
      recurrence: 'Daily',
      time: '07:00',
      triggers: [],
    }
  );

  const handleSave = () => {
    updateGridSchedule(grid.id, config);
    onClose();
  };

  const toggleTrigger = (trigger: ScheduleTriggerType) => {
    const triggers = config.triggers || [];
    if (triggers.includes(trigger)) {
      setConfig({
        ...config,
        triggers: triggers.filter((t) => t !== trigger),
      });
    } else {
      setConfig({
        ...config,
        triggers: [...triggers, trigger],
      });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div 
        className="absolute inset-0 bg-black/20 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative glass-dropdown rounded-2xl p-6 w-full max-w-md modal-enter">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-slate-800">Schedule Grid</h2>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="w-5 h-5" />
          </Button>
        </div>

        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <Label htmlFor="schedule-enabled" className="text-slate-700">
              Enable Scheduling
            </Label>
            <Switch
              id="schedule-enabled"
              checked={config.enabled}
              onCheckedChange={(checked) => setConfig({ ...config, enabled: checked })}
            />
          </div>

          {config.enabled && (
            <>
              <div className="space-y-4">
                <Label className="text-slate-700">Trigger Type</Label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => setConfig({ ...config, triggerType: 'time' })}
                    className={`p-4 rounded-xl border-2 transition-all ${
                      config.triggerType === 'time'
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <Clock className="w-6 h-6 mx-auto mb-2 text-slate-600" />
                    <div className="text-sm font-medium text-slate-700">Time-based</div>
                  </button>
                  <button
                    onClick={() => setConfig({ ...config, triggerType: 'new_filing' })}
                    className={`p-4 rounded-xl border-2 transition-all ${
                      config.triggerType !== 'time'
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <FileText className="w-6 h-6 mx-auto mb-2 text-slate-600" />
                    <div className="text-sm font-medium text-slate-700">New Data</div>
                  </button>
                </div>
              </div>

              {config.triggerType === 'time' ? (
                <div className="space-y-4">
                  <div>
                    <Label className="text-slate-700 mb-2 block">Recurrence</Label>
                    <Select
                      value={config.recurrence}
                      onValueChange={(value) => setConfig({ ...config, recurrence: value })}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select frequency" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Daily">Daily</SelectItem>
                        <SelectItem value="Weekly">Weekly</SelectItem>
                        <SelectItem value="Monthly">Monthly</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-slate-700 mb-2 block">Time</Label>
                    <input
                      type="time"
                      value={config.time}
                      onChange={(e) => setConfig({ ...config, time: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <Label className="text-slate-700">Trigger on new:</Label>
                  <div className="space-y-3">
                    <label className="flex items-center gap-3 p-3 rounded-lg border border-slate-200 cursor-pointer hover:bg-slate-50">
                      <input
                        type="checkbox"
                        checked={config.triggers?.includes('new_filing')}
                        onChange={() => toggleTrigger('new_filing')}
                        className="w-4 h-4 rounded border-slate-300 text-blue-500 focus:ring-blue-500"
                      />
                      <FileText className="w-5 h-5 text-slate-500" />
                      <span className="text-slate-700">New Filing</span>
                    </label>
                    <label className="flex items-center gap-3 p-3 rounded-lg border border-slate-200 cursor-pointer hover:bg-slate-50">
                      <input
                        type="checkbox"
                        checked={config.triggers?.includes('new_earnings_call')}
                        onChange={() => toggleTrigger('new_earnings_call')}
                        className="w-4 h-4 rounded border-slate-300 text-blue-500 focus:ring-blue-500"
                      />
                      <Mic className="w-5 h-5 text-slate-500" />
                      <span className="text-slate-700">New Earnings Call</span>
                    </label>
                  </div>
                  <p className="text-sm text-slate-500 bg-slate-50 p-3 rounded-lg">
                    Only rows for companies with new filings/calls will be regenerated.
                  </p>
                </div>
              )}
            </>
          )}
        </div>

        <div className="flex justify-end gap-3 mt-8">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            className="bg-blue-500 hover:bg-blue-600 text-white btn-glow"
          >
            Save Configuration
          </Button>
        </div>
      </div>
    </div>
  );
}
