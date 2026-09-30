import React from 'react';
import { CornerDownRight, Timer } from 'lucide-react';

import { DateTimePicker } from '../../../../../components/ui/date-time-picker';
import { useIsMobile } from '../../../../../components/ui/use-mobile';

import { FlowStateType } from '../../../types';
import { formatForDatetimeLocal } from '../../../../../utils/datetimeFormattor';


interface Props {
  state: FlowStateType;
  updateState: (updates: Partial<FlowStateType>) => void;
}

const Step4Additional: React.FC<Props> = ({ state, updateState }) => {
  const isMobile = useIsMobile();

  return (
    <div className="flex flex-col h-full animate-slide-up overflow-y-auto">
      <div className="space-y-6">
        {/* Override Toggle */}
        <div className="bg-white/5 p-5 rounded-xl border border-border">
          <div className="flex items-start justify-between">
            <div className="flex gap-4 flex-1 min-w-0">
              <div className="shrink-0">
                <div className="mt-1 p-2 rounded-lg bg-emerald-500/10 text-blue-500">
                  <CornerDownRight className="w-5 h-5" />
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-base font-medium text-foreground">
                  Override Parent Permissions
                </h3>
                <p className={`text-muted-foreground mt-1 leading-relaxed ${isMobile ? 'text-xs' : 'text-sm'}`}>
                  If enabled, this permission will take precedence over any conflicting permissions inherited from parent folders or groups.
                </p>
              </div>
            </div>
            <div className="relative inline-block w-12 mr-2 align-middle select-none transition duration-200 ease-in shrink-0">
              <button
                type="button"
                role="toggle"
                aria-checked={state.overrideParent}
                onClick={() => updateState({ overrideParent: !state.overrideParent })}
                className={`relative flex-shrink-0 w-11 h-6 rounded-full transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-[#FF7619]/50 cursor-pointer ${
                  state.overrideParent ? "bg-[#FF7619]" : "bg-white/20"
                }`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform duration-200 ${
                    state.overrideParent ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>
          </div>
        </div>

        {/* Expiration Date */}
        <div className="bg-white/5 p-5 rounded-xl border border-border">
          <div className="flex items-start gap-4 mb-4">
            <div className="mt-1 p-2 rounded-lg bg-purple-500/10 text-purple-500 shrink-0">
              <Timer className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-base font-medium text-foreground">
                Expiration Date
              </h3>
              <p className={`text-muted-foreground mt-1 ${isMobile ? 'text-xs' : 'text-sm'}`}>
                Set a date when this permission will automatically expire. Leave blank for permanent access.
              </p>
            </div>
          </div>
          <div className="ps-0 md:ps-[51px]">
            <label className="block text-xs font-medium text-muted-foreground mb-1 uppercase tracking-wider">
              Expire At
            </label>
            <div className="w-auto inline-flex">
              <DateTimePicker
                value={state.expirationDate ? new Date(state.expirationDate) : undefined}
                onChange={(date) => updateState({ expirationDate: date ? formatForDatetimeLocal(date) : '' })}
                className="w-full bg-background text-white/90 cursor-pointer"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Step4Additional;