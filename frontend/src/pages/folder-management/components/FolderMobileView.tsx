import React from 'react';
import { Edit2, Trash2, Users, Upload, Move, Download, MoreVertical, Share2, FileUserIcon, Settings } from 'lucide-react';
import { Button } from '../../../components/ui/button.tsx';
import { Popover, PopoverContent, PopoverTrigger } from '../../../components/ui/popover.tsx';
import { MenuItem } from '../../../components/ui/menu-item.tsx';
import { formatFileSize } from '../../../utils/formatFileSize.ts';
import { FolderItem, FileItem } from '../../../features/file-manager/fileManagerType.ts';
import { getFileIcon, getSeverityDot, getCategoryBadge, formatDate } from '../utils/folderManagementUtils.tsx';
import { GlassFolderIcon } from '../../../assets/Icons/Icons.tsx';

interface FolderMobileViewProps {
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
  onDownloadFile: (fileId: string, fileName: string) => void;
  onAccessFile: (file: FileItem) => void;
  onPolicyShare: (file: FileItem) => void;
  onMoveFile: (file: FileItem) => void;
  onShowFileSeverity: (file: FileItem) => void;
}

export function FolderMobileView({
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
  onDownloadFile,
  onAccessFile,
  onPolicyShare,
  onMoveFile,
  onShowFileSeverity,
}: FolderMobileViewProps) {
  return (
    <div className="p-2">
      {/* EMPTY STATE */}
      {filteredFolders.length === 0 && filteredFiles.length === 0 && (
        <div className="flex flex-col items-center justify-center py-12 text-gray-400 transition-all">
          <Upload className="w-8 h-8 mb-3 text-gray-500" />
          <p className="text-sm font-medium text-gray-300">Drag & Drop files and folders here</p>
          <p className="text-xs text-gray-500 mt-1">or click Upload to browse</p>
        </div>
      )}

      {/* FOLDERS */}
      {filteredFolders.length > 0 && (
        <div className="space-y-2 mb-3">
          <h3 className="text-xs font-medium text-gray-400 uppercase tracking-wider">Folders</h3>
          {filteredFolders.map((folder) => (
            <div
              key={folder._id}
              onClick={() => onFolderClick(folder)}
              className="bg-[#0a0a0f]/30 rounded-lg p-3 hover:bg-[#0a0a0f]/50 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2 mb-2">
                <GlassFolderIcon width={24} height={24} />
                <div className="flex-1 min-w-0">
                  <h3 className="text-white font-medium truncate text-sm">{folder.name}</h3>
                  <p className="text-gray-400 text-xs">
                    {formatDate(folder.createdAt)} • {formatFileSize(folder.size)}
                  </p>
                </div>
                <div onClick={(e) => e.stopPropagation()}>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="w-6 h-6 text-white hover:text-orange-400"
                      >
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
            </div>
          ))}
        </div>
      )}

      {/* FILES */}
      {filteredFiles.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-xs font-medium text-gray-400 uppercase tracking-wider">Files</h3>
          {filteredFiles.map((file) => (
            <div
              key={file._id}
              onClick={() => onFileClick(file)}
              className="bg-[#0a0a0f]/30 rounded-lg p-3 hover:bg-[#0a0a0f]/50 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2 mb-2">
                <div className="flex items-center gap-1">
                  <input
                    type="checkbox"
                    checked={selectedFiles.includes(file._id)}
                    onChange={() => onToggleFileSelection(file._id)}
                    onClick={(e) => e.stopPropagation()}
                    className="accent-[#FF7619] cursor-pointer w-3 h-3"
                  />
                  {getSeverityDot(file.metadata?.severity)}
                </div>
                <div className="w-6 h-6 rounded bg-white/5 flex items-center justify-center flex-shrink-0">
                  {getFileIcon(file.fileType)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1">
                    <h3 className="text-white font-medium truncate text-sm">{file.name}</h3>
                    {getCategoryBadge(file.metadata?.category)}
                  </div>
                  <p className="text-gray-400 text-xs">
                    {formatDate(file.uploadedDate)} •{' '}
                    {file.fileSize ? `${(file.fileSize / 1024).toFixed(2)} KB` : 'N/A'}
                  </p>
                </div>
                <div onClick={(e) => e.stopPropagation()}>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="w-6 h-6 text-white hover:text-orange-400"
                      >
                        <MoreVertical className="w-3 h-3" />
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
            </div>
          ))}
        </div>
      )}
    </div>
  );
}