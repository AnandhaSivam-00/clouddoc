import React from 'react';
import { Search, Filter, Upload, Move, Settings } from 'lucide-react';
import { Button } from '../../../components/ui/button.tsx';
import { Input } from '../../../components/ui/input.tsx';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../components/ui/select.tsx';

type SearchFilter = 'all' | 'folders' | 'files' | 'category' | 'severity';

interface FolderManagementToolbarProps {
  isMobile: boolean;
  searchText: string;
  setSearchText: (val: string) => void;
  searchFilter: SearchFilter;
  setSearchFilter: (val: SearchFilter) => void;
  selectedFilesCount: number;
  onMoveFiles: () => void;
  onShowSeverity: (e: React.MouseEvent) => void;
  onUploadFile: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onUploadFolder: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export function FolderManagementToolbar({
  isMobile,
  searchText,
  setSearchText,
  searchFilter,
  setSearchFilter,
  selectedFilesCount,
  onMoveFiles,
  onShowSeverity,
  onUploadFile,
  onUploadFolder,
}: FolderManagementToolbarProps) {
  return (
    <div
      className={`${isMobile ? 'px-0' : 'px-4 py-4'} flex ${
        isMobile ? 'flex-col gap-2' : 'gap-3 justify-between items-center'
      }`}
    >
      <div className={`${isMobile ? 'w-full mb-2' : 'flex gap-4 flex-1'}`}>
        {/* Search Input */}
        <div className={`${isMobile ? 'mb-2' : 'flex-1'} relative`}>
          <Search
            className={`absolute left-2 top-1/2 transform -translate-y-1/2 ${
              isMobile ? 'w-3 h-3' : 'w-5 h-5'
            } text-gray-400`}
          />
          <Input
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            type="text"
            placeholder={isMobile ? 'Search...' : 'Search…'}
            className={`w-full ${
              isMobile ? 'pl-7 h-9 text-xs px-7' : 'pl-11 h-12 text-base'
            } bg-[#1a1a2e]/60 border-white/10 text-white placeholder:text-gray-500 rounded-lg`}
          />
        </div>

        {/* Filter Select */}
        <Select
          value={searchFilter}
          onValueChange={(value) => setSearchFilter(value as SearchFilter)}
        >
          <SelectTrigger
            className={`${
              isMobile ? 'w-full h-7 text-xs' : 'w-48 h-12! text-base'
            } bg-white/5 border-white/10 text-white`}
          >
            <Filter className={`${isMobile ? 'w-3 h-3' : 'w-4 h-4'} mr-1`} />
            <SelectValue placeholder="Filter by" />
          </SelectTrigger>
          <SelectContent className="bg-[#1a1a2e] border-white/10 text-white">
            <SelectItem value="all">All</SelectItem>
            <SelectItem value="folders">Folders</SelectItem>
            <SelectItem value="files">Files</SelectItem>
            <SelectItem value="category">Category</SelectItem>
            <SelectItem value="severity">Severity</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className={`flex ${isMobile ? 'gap-1 w-full' : 'gap-4'}`}>
        {/* Hidden file inputs */}
        <input id="fileUpload" type="file" multiple onChange={onUploadFile} className="hidden" />
        <input
          id="folderUpload"
          type="file"
          multiple
          {...({ webkitdirectory: '', directory: '' } as any)}
          onChange={onUploadFolder}
          className="hidden"
        />

        {/* Upload File Button */}
        <label htmlFor="fileUpload" className="cursor-pointer flex-1">
          <div
            className={`${
              isMobile ? 'h-8 px-2 text-xs' : 'h-10 px-4 text-sm'
            } rounded-lg text-white font-medium flex items-center justify-center`}
            style={{
              backgroundColor: '#FF7619',
              boxShadow: '0 4px 10px -2px rgba(255, 118, 25, 0.3)',
            }}
          >
            <Upload className={`${isMobile ? 'w-3 h-3' : 'w-4 h-4'} ${isMobile ? 'mr-1' : 'mr-2'}`} />
            {isMobile ? 'File' : 'Upload File'}
          </div>
        </label>

        {/* Upload Folder Button */}
        <label htmlFor="folderUpload" className="cursor-pointer flex-1">
          <div
            className={`${
              isMobile ? 'h-8 px-2 text-xs' : 'h-10 w-40 px-4 text-sm'
            } rounded-lg text-white font-medium flex items-center justify-center`}
            style={{
              backgroundColor: '#FF7619',
              boxShadow: '0 4px 10px -2px rgba(255, 118, 25, 0.3)',
            }}
          >
            <Upload
              className={`${isMobile ? 'w-3 h-3' : 'w-5! h-6'} ${isMobile ? 'mr-1' : 'mr-2'}`}
            />
            {isMobile ? 'Folder' : 'Upload Folder'}
          </div>
        </label>

        {/* Move & Settings (when files selected) */}
        {selectedFilesCount > 0 && (
          <>
            <Button
              onClick={onMoveFiles}
              className={`flex items-center rounded-lg ${
                isMobile ? 'text-xs h-8 px-2' : 'text-sm h-10'
              } gap-1 bg-[#FF7619] text-white`}
            >
              <Move className={`${isMobile ? 'w-3 h-3' : 'w-4 h-4'}`} />
              Move
            </Button>
            <Button
              onClick={onShowSeverity}
              className={`flex items-center rounded-lg ${
                isMobile ? 'text-xs h-8 px-2' : 'text-sm h-10'
              } gap-1 bg-[#FF7619] text-white`}
            >
              <Settings className={`${isMobile ? 'w-3 h-3' : 'w-4 h-4'}`} />
              Settings
            </Button>
          </>
        )}
      </div>
    </div>
  );
}