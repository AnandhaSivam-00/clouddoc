import React from 'react';
import {
  Edit2,
  Trash2,
  Users,
  Upload,
  Move,
  Download,
  MoreVertical,
  Share2,
  FileUserIcon,
  Settings,
} from 'lucide-react';
import { Button } from '../../../components/ui/button.tsx';
import { Popover, PopoverContent, PopoverTrigger } from '../../../components/ui/popover.tsx';
import { MenuItem } from '../../../components/ui/menu-item.tsx';
import { Tooltip, TooltipContent, TooltipTrigger } from '../../../components/ui/tooltip.tsx';
import { formatFileSize } from '../../../utils/formatFileSize.ts';
import { FolderItem, FileItem } from '../../../features/file-manager/fileManagerType.ts';
import { getFileIcon, getSeverityDot, getCategoryBadge, formatDate } from '../utils/folderManagementUtils.tsx';
import { GlassFolderIcon } from '../../../assets/Icons/Icons.tsx';

interface FolderTableProps {
  filteredFolders: FolderItem[];
  filteredFiles: FileItem[];
  selectedFiles: string[];
  onFolderClick: (folder: FolderItem) => void;
  onFileClick: (file: FileItem) => void;
  onToggleFileSelection: (fileId: string) => void;
  onEditFolder: (folder: FolderItem) => void;
  onDeleteFolder: (folder: FolderItem) => void;
  onMoveFolder: (folder: FolderItem) => void;
  onAccessFolder: (folder: FolderItem) => void;
  onDownloadFolder: (folderId: string, folderName: string) => void;
  onEditFile: (file: FileItem) => void;
  onDeleteFile: (file: FileItem) => void;
  onShareFile: (file: FileItem) => void;
  onPolicyShare: (file: FileItem) => void;
  onDownloadFile: (fileId: string, fileName: string) => void;
  onAccessFile: (file: FileItem) => void;
  onMoveFile: (file: FileItem) => void;
  onShowFileSeverity: (file: FileItem) => void;
}

export function FolderTable({
  filteredFolders,
  filteredFiles,
  selectedFiles,
  onFolderClick,
  onFileClick,
  onToggleFileSelection,
  onEditFolder,
  onDeleteFolder,
  onMoveFolder,
  onAccessFolder,
  onDownloadFolder,
  onEditFile,
  onDeleteFile,
  onShareFile,
  onPolicyShare,
  onDownloadFile,
  onAccessFile,
  onMoveFile,
  onShowFileSeverity,
}: FolderTableProps) {
  return (
    <div className="overflow-x-auto -mx-4 px-4">
      <div className="min-w-[600px]">
        {/* Table Header */}
        <div className="grid grid-cols-[40px_4px_60px_1fr_120px_80px_140px] pl-4 py-4 border-b border-white/10 bg-white/5 items-center">
          <span className="text-xs font-semibold text-gray-300 uppercase tracking-wider">Select</span>
          <span></span>
          <span className="flex justify-center text-xs font-semibold text-gray-300 uppercase tracking-wider">Type</span>
          <span className="text-xs font-semibold text-gray-300 uppercase tracking-wider">Name</span>
          <span className="text-xs font-semibold text-gray-300 uppercase tracking-wider text-center">Modified</span>
          <span className="text-xs font-semibold text-gray-300 uppercase tracking-wider text-right pr-3">Size</span>
          <span className="text-xs font-semibold text-gray-300 uppercase tracking-wider text-center">Actions</span>
        </div>

        <div className="divide-y divide-white/5">
          {/* EMPTY STATE */}
          {filteredFolders.length === 0 && filteredFiles.length === 0 && (
            <div className="flex flex-col items-center justify-center py-20 mx-6 my-6 rounded-xl text-gray-400 transition-all">
              <Upload className="w-12 h-12 mb-4 text-gray-500" />
              <p className="text-lg font-medium text-gray-300">Drag & Drop files or folders here</p>
              <p className="text-sm text-gray-500 mt-1">or click Upload to browse</p>
            </div>
          )}

          {/* FOLDERS */}
          {filteredFolders.map((folder) => (
            <div
              key={folder._id}
              onClick={() => onFolderClick(folder)}
              className="grid grid-cols-[40px_4px_60px_1fr_120px_80px_140px] pl-4 py-4 items-center hover:bg-white/5 transition-all cursor-pointer group"
            >
              <div></div>
              <span></span>
              {/* Icon */}
              <div className="flex justify-center mx-auto">
                <GlassFolderIcon width={24} height={24} />
              </div>
              {/* Name */}
              <div className="min-w-0 pr-6">
                <span className="text-white text-sm font-medium truncate group-hover:text-[#FF7619] transition-colors">
                  {folder.name}
                </span>
              </div>
              {/* Modified */}
              <div className="text-center text-xs text-gray-400">{formatDate(folder.createdAt)}</div>
              {/* Size */}
              <div className="text-right text-xs text-gray-400">{formatFileSize(folder.size)}</div>
              {/* Actions */}
              <div className="flex justify-center" onClick={(e) => e.stopPropagation()}>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="ghost" size="icon" className="text-white hover:text-orange-400">
                      <MoreVertical className="w-4 h-4" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent
                    align="end"
                    side="bottom"
                    className="w-44 p-1 bg-[#1a1a2e] border border-white/10"
                  >
                    <MenuItem
                      icon={<Edit2 className="w-4 h-4" />}
                      label="Edit"
                      onClick={() => onEditFolder(folder)}
                    />
                    <MenuItem
                      icon={<Users className="w-4 h-4" />}
                      label="Manage Access"
                      onClick={() => onAccessFolder(folder)}
                    />
                    <MenuItem
                      icon={<Move className="w-4 h-4" />}
                      label="Move"
                      onClick={() => onMoveFolder(folder)}
                    />
                    <MenuItem
                      icon={<Download className="w-4 h-4 text-green-400" />}
                      label="Download Folder"
                      onClick={() => onDownloadFolder(folder._id, folder.name)}
                    />
                    <MenuItem
                      icon={<Trash2 className="w-4 h-4 text-red-400" />}
                      label="Delete"
                      danger
                      onClick={() => onDeleteFolder(folder)}
                    />
                  </PopoverContent>
                </Popover>
              </div>
            </div>
          ))}

          {/* FILES */}
          {filteredFiles.map((file) => (
            <div
              key={file._id}
              onClick={() => onFileClick(file)}
              className="grid grid-cols-[40px_4px_60px_1fr_120px_80px_140px] pl-4 py-4 items-center hover:bg-white/5 transition-all cursor-pointer group"
            >
              {/* Select */}
              <div className="flex justify-center">
                <input
                  type="checkbox"
                  checked={selectedFiles.includes(file._id)}
                  onChange={() => onToggleFileSelection(file._id)}
                  onClick={(e) => e.stopPropagation()}
                  className="accent-[#FF7619] cursor-pointer"
                />
              </div>
              <div className="flex">{getSeverityDot(file.metadata?.severity)}</div>
              {/* Icon */}
              <div className="flex justify-center">
                {/* <div className="w-8 h-8 rounded bg-white/5 flex items-center justify-center group-hover:bg-white/10 transition-colors"> */}
                  {getFileIcon(file.fileType)}
                {/* </div> */}
              </div>
              {/* Name */}
              <div className="min-w-0 pr-6 flex items-center gap-2">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span className="text-white text-sm font-medium truncate group-hover:text-[#FF7619] transition-colors cursor-default block max-w-full">
                      {file.name}
                    </span>
                  </TooltipTrigger>
                  <TooltipContent side="top" sideOffset={6}>
                    <span className="max-w-sm break-all">{file.name}</span>
                  </TooltipContent>
                </Tooltip>
                {getCategoryBadge(file.metadata?.category)}
              </div>
              {/* Modified */}
              <div className="text-center text-xs text-gray-400">{formatDate(file.uploadedDate)}</div>
              {/* Size */}
              <div className="text-right text-xs text-gray-400">
                {file.fileSize ? `${(file.fileSize / 1024).toFixed(2)} KB` : 'N/A'}
              </div>
              {/* Actions */}
              <div className="flex justify-center" onClick={(e) => e.stopPropagation()}>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="ghost" size="icon" className="text-white hover:text-orange-400">
                      <MoreVertical className="w-4 h-4" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent
                    align="end"
                    side="bottom"
                    className="w-44 p-1 bg-[#1a1a2e] border border-white/10"
                  >
                    <MenuItem
                      icon={<Edit2 className="w-4 h-4" />}
                      label="Edit"
                      onClick={() => onEditFile(file)}
                    />
                    <MenuItem
                      icon={<Users className="w-4 h-4" />}
                      label="Manage Access"
                      onClick={() => onAccessFile(file)}
                    />
                    <MenuItem
                      icon={<Share2 className="w-4 h-4" />}
                      label="share"
                      onClick={() => onShareFile(file)}
                    />
                    {file.metadata.category === 'policy' && (
                      <MenuItem
                        icon={<FileUserIcon className="w-4 h-4" />}
                        label="PolicyShare"
                        onClick={() => onPolicyShare(file)}
                      />
                    )}
                    <MenuItem
  icon={<Move className="w-4 h-4" />}
  label="Move"
  onClick={() => onMoveFile(file)}
/>
<MenuItem
  icon={<Settings className="w-4 h-4" />}
  label="Severity"
  onClick={() => onShowFileSeverity(file)}
/>
                    <MenuItem
                      icon={<Download className="w-4 h-4 text-green-400" />}
                      label="Download"
                      onClick={() => onDownloadFile(file._id, file.name)}
                    />
                    <MenuItem
                      icon={<Trash2 className="w-4 h-4 text-red-400" />}
                      label="Delete"
                      danger
                      onClick={() => onDeleteFile(file)}
                    />
                  </PopoverContent>
                </Popover>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}