import React from 'react';
import { Home, ChevronRight, Building2 } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../components/ui/select.tsx';

interface BreadcrumbItem {
  id: string;
  name: string;
}

interface FolderManagementNavBarProps {
  isMobile: boolean;
  isSuperAdmin: boolean;
  orgId: string | null;
  organisaitons: any[];
  breadcrumb: BreadcrumbItem[];
  onNavigateHome: () => void;
  onNavigateToBreadcrumb: (index: number) => void;
  onOrgChange: (value: string) => void;
}

export function FolderManagementNavBar({
  isMobile,
  isSuperAdmin,
  orgId,
  organisaitons,
  breadcrumb,
  onNavigateHome,
  onNavigateToBreadcrumb,
  onOrgChange,
}: FolderManagementNavBarProps) {
  return (
    <div
      className={`${isMobile ? 'flex flex-col gap-3' : 'flex justify-between items-center px-4'} py-3`}
    >
      {/* Organisation Filter - Super Admin Only */}
      {isSuperAdmin && (
        <div
          className={`
            ${isMobile ? 'order-1 w-full pb-4' : 'order-2'}
            flex items-center ${isMobile ? 'justify-start' : 'justify-end'}
          `}
        >
          {/* <div className="flex items-center gap-3 bg-[#1a1a2e]/60 border border-white/10 rounded-xl px-4 py-3 w-full sm:w-auto">
            <span className="text-sm text-gray-400 whitespace-nowrap">Select Organisation:</span> */}
            <Select value={orgId || ''} onValueChange={onOrgChange}>
              <SelectTrigger className="w-full sm:w-64 bg-white/5 border-white/10 text-white">
                <Building2 className="w-3.5 h-3.5 text-gray-400" /><SelectValue placeholder="Choose organisation" />
              </SelectTrigger>
              <SelectContent className="bg-[#1a1a2e] border-white/10 text-white">
                {organisaitons?.map((org: any) => (
                  <SelectItem key={org._id} value={org._id}>
                    {org.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          {/* </div> */}
        </div>
      )}

      {/* Breadcrumb Navigation */}
      <div
        className={`
          ${isMobile ? 'order-2 text-xs overflow-x-auto' : 'order-1 text-sm self-end'}
          flex items-center gap-1 whitespace-nowrap
        `}
      >
        <button
          onClick={onNavigateHome}
          className="flex items-center gap-1 text-gray-400 hover:text-[#FF7619] transition-colors flex-shrink-0"
        >
          <Home className={`${isMobile ? 'w-3 h-3' : 'w-4 h-4'}`} />
          <span>Root</span>
        </button>

        {breadcrumb.map((item, index) => (
          <span key={item.id} className="flex items-center gap-2">
            <ChevronRight className={`${isMobile ? 'w-3 h-3' : 'w-4 h-4'} text-gray-600`} />
            <button
              onClick={() => onNavigateToBreadcrumb(index)}
              className="text-gray-400 hover:text-[#FF7619] transition-colors whitespace-nowrap"
            >
              {item.name}
            </button>
          </span>
        ))}
      </div>
    </div>
  );
}