import React from 'react';
import { FolderPlus, FilePlus2 } from 'lucide-react';
import { Button } from '../../../components/ui/button.tsx';

interface FolderManagementHeaderProps {
  isMobile: boolean;
  currentOrgName?: string | null;
  onCreateFile: () => void;
  onCreateFolder: () => void;
}

export function FolderManagementHeader({
  isMobile,
  currentOrgName,
  onCreateFile,
  onCreateFolder,
}: FolderManagementHeaderProps) {
  if (isMobile) {
    return (
      <div className="w-full">
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1 min-w-0 pr-2">
            <h1 className="text-lg font-bold text-white mb-1 truncate">File Manager</h1>
            <p className="text-gray-400 text-xs truncate">
              Manage your files and folders
              {currentOrgName && (
                <span className="ml-2 text-[#FF7619]">• {currentOrgName}</span>
              )}
            </p>
          </div>
          <div className="flex gap-1 flex-shrink-0">
            <Button
              onClick={onCreateFile}
              className="h-8 px-2 bg-[#FF7619] hover:bg-[#FF7619]/90 rounded-lg transition-all shadow-lg text-white font-semibold text-xs"
            >
              <FilePlus2 className="w-3 h-3 mr-1" />
              File
            </Button>
            <Button
              onClick={onCreateFolder}
              className="h-8 px-2 bg-[#FF7619] hover:bg-[#FF7619]/90 rounded-lg transition-all shadow-lg text-white font-semibold text-xs"
            >
              <FolderPlus className="w-3 h-3 mr-1" />
              Folder
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start justify-between">
      <div>
        <h1 className="text-3xl mb-2 font-bold text-white">File Manager</h1>
        <p className="text-gray-400">Manage your files and folders</p>
      </div>
      <div className="flex gap-2">
        <Button
          onClick={onCreateFile}
          className="h-12 px-6 rounded-lg transition-all shadow-lg text-white font-semibold cursor-pointer"
          style={{
            backgroundColor: '#FF7619',
            boxShadow: '0 10px 15px -3px rgba(255, 118, 25, 0.3)',
          }}
        >
          <FilePlus2 className="w-5 h-5 mr-2" />
          Create File
        </Button>
        <Button
          onClick={onCreateFolder}
          className="h-12 px-6 rounded-lg transition-all shadow-lg text-white font-semibold cursor-pointer"
          style={{
            backgroundColor: '#FF7619',
            boxShadow: '0 10px 15px -3px rgba(255, 118, 25, 0.3)',
          }}
        >
          <FolderPlus className="w-5 h-5 mr-2" />
          Create Folder
        </Button>
      </div>
    </div>
  );
}