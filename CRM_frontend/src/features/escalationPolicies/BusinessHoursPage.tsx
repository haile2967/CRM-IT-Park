import React from 'react';
import { Calendar } from 'lucide-react';
import AppShell from '../../components/layout/AppShell';
import { BusinessHoursPanel } from './BusinessHoursPanel';

export const BusinessHoursPage: React.FC = () => {
  return (
    <AppShell
      title="Business Hours & Holidays"
      subtitle="Ethiopian IT Park — Operating Hours Calendar & Public Holidays"
      fullWidth
    >
      <div className="space-y-6">
        <div className="p-6 rounded-2xl bg-white dark:bg-[#0f172a]/95 border border-slate-200 dark:border-slate-800/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-cyan-600" />
              <h1 className="text-xl font-bold text-slate-900 dark:text-white">
                Business Hours & Holidays
              </h1>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Configure official Ethiopian IT Park working days, operating hours, timezone, and public holidays used by SLA clocks and scheduling.
            </p>
          </div>
        </div>

        <BusinessHoursPanel />
      </div>
    </AppShell>
  );
};

export default BusinessHoursPage;
