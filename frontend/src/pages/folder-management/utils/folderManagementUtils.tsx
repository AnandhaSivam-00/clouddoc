import { FileText, Image, Video, Music, File } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '../../../components/ui/tooltip.tsx';
import { 
  GlassCodeEditorIcon, 
  GlassFileIcon, 
  GlassHeadPhonesIcon, 
  GlassImageIcon, 
  GlassVideoIcon 
} from '../../../assets/Icons/Icons.tsx';

export const getFileIcon = (fileType: string) => {
  const t = fileType?.toLowerCase();

  switch (true) {
    // Documents
    case ["docx", "doc", "xlsx", "xls", "pptx", "ppt", "txt", "csv", "pdf"].includes(t):
      return <GlassFileIcon width={24} height={24} />;

    // Images
    case ["jpg", "jpeg", "png", "gif", "webp", "svg", "bmp"].includes(t):
      return <GlassImageIcon width={24} height={24} />;

    // Videos
    case ["mp4", "webm", "mov", "avi", "mkv"].includes(t):
      return <GlassVideoIcon width={24} height={24} />;

    // Audio
    case ["mp3", "wav", "ogg", "aac", "flac"].includes(t):
      return <GlassHeadPhonesIcon width={24} height={24} />;

    // Default
    default:
      return <GlassFileIcon width={24} height={24} />;
  }
};

export const getSeverityDot = (severity?: string) => {
  if (!severity) return null;

  const colorMap: Record<string, string> = {
    info: 'bg-blue-400',
    standard: 'bg-green-400',
    high: 'bg-orange-400',
    critical: 'bg-red-500',
  };

  const labelMap: Record<string, string> = {
    info: 'Info',
    standard: 'Standard',
    high: 'High',
    critical: 'Critical',
  };

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          className={`
            inline-block
            w-2.5 h-2.5
            rounded-full
            ${colorMap[severity]}
            shrink-0
            cursor-default
          `}
        />
      </TooltipTrigger>
      <TooltipContent side="top" sideOffset={6}>
        <span className="text-xs font-medium">Severity: {labelMap[severity]}</span>
      </TooltipContent>
    </Tooltip>
  );
};

export const getCategoryBadge = (category?: string) => {
  if (!category) return null;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          className="
            ml-2 px-2 py-0.5
            text-[10px] font-medium
            rounded-md
            border border-white/10
            bg-white/5
            text-gray-300
            whitespace-nowrap
            cursor-default
          "
        >
          {category}
        </span>
      </TooltipTrigger>
      <TooltipContent side="top" sideOffset={6}>
        <span className="text-xs font-medium">Category: {category}</span>
      </TooltipContent>
    </Tooltip>
  );
};

export const getTemplateBadge = (isTemplate?: boolean) => {
  if (!isTemplate) return null;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="ml-2 px-2 py-0.5 text-[10px] font-semibold rounded-md border border-[#FF7619]/40 bg-[#FF7619]/10 text-[#FF7619] whitespace-nowrap cursor-default">
          Template
        </span>
      </TooltipTrigger>
      <TooltipContent side="top" sideOffset={6}>
        <span className="text-xs font-medium">
          Org branding (name &amp; logo) is injected dynamically for each viewer
        </span>
      </TooltipContent>
    </Tooltip>
  );
};

export const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};

export const FILE_TYPES = [
  { value: 'docx', label: 'Document (.docx)', icon: FileText },
  { value: 'pptx', label: 'Presentation (.pptx)', icon: FileText },
  { value: 'xlsx', label: 'Spreadsheet (.xlsx)', icon: FileText },
  { value: 'txt', label: 'Text File (.txt)', icon: FileText },
];

export function FolderManagementSkeleton() {
  return (
    <div className="min-h-screen w-full overflow-x-hidden px-6 py-6 space-y-6">
      {/* Header skeleton */}
      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <div className="h-8 w-48 rounded-lg bg-white/10 animate-pulse" />
          <div className="h-4 w-64 rounded bg-white/5 animate-pulse" />
        </div>
        <div className="flex gap-2">
          <div className="h-12 w-32 rounded-lg bg-white/10 animate-pulse" />
          <div className="h-12 w-36 rounded-lg bg-white/10 animate-pulse" />
        </div>
      </div>

      {/* Navbar skeleton */}
      <div className="flex justify-between items-center px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="h-5 w-16 rounded bg-white/10 animate-pulse" />
          <div className="h-4 w-4 rounded bg-white/5 animate-pulse" />
          <div className="h-5 w-24 rounded bg-white/10 animate-pulse" />
        </div>
        <div className="h-10 w-56 rounded-lg bg-white/10 animate-pulse" />
      </div>

      {/* Toolbar skeleton */}
      <div className="flex gap-3 items-center">
        <div className="flex-1 h-12 rounded-lg bg-white/10 animate-pulse" />
        <div className="h-12 w-48 rounded-lg bg-white/10 animate-pulse" />
        <div className="h-10 w-32 rounded-lg bg-white/10 animate-pulse" />
        <div className="h-10 w-36 rounded-lg bg-white/10 animate-pulse" />
      </div>

      {/* Table skeleton */}
      <div className="bg-[#1a1a2e]/60 backdrop-blur-xl rounded-2xl border border-white/10 overflow-hidden">
        {/* Table header */}
        <div className="grid grid-cols-[40px_4px_60px_1fr_120px_80px_140px] pl-4 py-4 border-b border-white/10 bg-white/5 items-center gap-2">
          {[40, 0, 40, 200, 80, 50, 60].map((w, i) =>
            w > 0 ? (
              <div
                key={i}
                className="h-3 rounded bg-white/10 animate-pulse"
                style={{ width: w, maxWidth: '100%' }}
              />
            ) : (
              <span key={i} />
            )
          )}
        </div>

        {/* Table rows */}
        <div className="divide-y divide-white/5">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="grid grid-cols-[40px_4px_60px_1fr_120px_80px_140px] pl-4 py-4 items-center gap-2"
            >
              <div className="h-4 w-4 rounded bg-white/10 animate-pulse" />
              <span />
              <div className="h-6 w-6 rounded-md bg-white/10 animate-pulse mx-auto" />
              <div
                className="h-4 rounded bg-white/10 animate-pulse"
                style={{ width: `${55 + ((i * 37) % 40)}%` }}
              />
              <div className="h-3 w-20 rounded bg-white/10 animate-pulse mx-auto" />
              <div className="h-3 w-12 rounded bg-white/10 animate-pulse ml-auto" />
              <div className="h-7 w-7 rounded-full bg-white/10 animate-pulse mx-auto" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}