import { Loader, FilePlus2, FolderPlus } from 'lucide-react';
import { Button } from '../../components/ui/button.tsx';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../../components/ui/dialog.tsx';
import { Label } from '../../components/ui/label.tsx';
import { Input } from '../../components/ui/input.tsx';
import { Alert, AlertDescription, AlertTitle } from '../../components/ui/alert.tsx';

import { FileShareModal } from '../../components/FileShareModal.tsx';
import { FileSeverityCategoryModal } from '../../components/FileSeverityCategoryModal.tsx';
import { EditFolderModal } from './modals/EditFolderModal.tsx';
import { CreateFolderModal } from './modals/CreateFolderModal.tsx';
import { DeleteFolderModal } from './modals/DeleteFolderModal.tsx';
import { DeleteFileModal } from './modals/DeleteFileModal.tsx';
import { MoveFilesModal } from './modals/MoveFilesModal.tsx';
import { EditFileModal } from './modals/EditFileModal.tsx';
import { MoveFolderModal } from './modals/MoveFolderModal.tsx';
import SharePolicyModal from './modals/SharePolicyModal.tsx';

import { FolderManagementHeader } from './components/FolderManagementHeader.tsx';
import { FolderManagementNavBar } from './components/FolderManagementNavbar.tsx';
import { FolderManagementToolbar } from './components/FolderManagementToolbar.tsx';
import { FolderTable } from './components/FolderTable.tsx';
import { FolderMobileView } from './components/FolderMobileView.tsx';
import { FILE_TYPES, FolderManagementSkeleton } from './utils/folderManagementUtils.tsx';

import { useFolderManagement } from './hooks/useFolderManagement.ts';
import { toggleFileSelection } from '../../features/file-manager/fileManagerSlice.ts';
import { resetNavigationToRoot, setCurrentOrgId } from '../../features/file-manager/fileManagerSlice.ts';
import { downloadFolder } from '../../features/file-manager/fileManagerApi.ts';
import { MediaViewerDialog } from '../../components/MediaViewDialog.tsx';


export function FolderManagement() {
  const {
    // State / selectors
    currentOrgName,
    isMobile,
    currentFolderId,
    loading,
    selectedFiles,
    organisaitons,
    orgId,
    rootFolderId,
    breadcrumb,
    isInitialLoad,
    user,
    filteredFolders,
    filteredFiles,
    isDragging,
    alert,
    fileName,
    setFileName,
    fileType,
    setFileType,
    isTemplate,
    setIsTemplate,
    searchFilter,
    setSearchFilter,
    searchText,
    setSearchText,
    selectedFolder,
    setSelectedFolder,
    selectedFile,
    setSelectedFile,
    selectedDestinationFolder,
    setSelectedDestinationFolder,
    // Modal states
    showCreateModal,
    setShowCreateModal,
    showEditModal,
    setShowEditModal,
    showEditFileModal,
    setShowEditFileModal,
    showDeleteModal,
    setShowDeleteModal,
    showMoveFolderModal,
    setShowMoveFolderModal,
    showMoveFilesModal,
    setShowMoveFilesModal,
    showDeleteFileModal,
    setShowDeleteFileModal,
    showSeverityModal,
    setShowSeverityModal,
    showShareModal,
    setShowShareModal,
    showCreateFileModal,
    setShowCreateFileModal,
    showPolicyShareModal,
    setShowPolicyShareModal,
    showMediaViewer,
    setShowMediaViewer,
    mediaFile,
    // Handlers
    handleShareFile,
    handleDownload,
    handlePolicyShare,
    handleShowSeverity,
    openMoveFolderModal,
    openMoveFilesModal,
    handleFolderDoubleClick,
    handleNavigateHome,
    handleNavigateToBreadcrumb,
    openEditModal,
    openEditFileModal,
    openDeleteModal,
    openAccessModal,
    openDeleteFileModal,
    openFileView,
    handleDragOver,
    handleDragLeave,
    handleDrop,
    handleUnifiedUpload,
    handleCreateFile,
    dispatch,
    handleMoveFile,
    handleShowFileSeverity,
    navigate,
    setMediaFile,
  } = useFolderManagement();

  if (isInitialLoad) {
    return  <FolderManagementSkeleton />;
  }

  const handleAccessFolder = (folder: any) =>
    openAccessModal({
      type: 'folder',
      data: {
        resourceId: folder._id,
        resourceName: folder.name,
        resourceType: 'folder',
        createdBy: folder.createdBy,
        updatedBy: folder.updatedBy,
        createdAt: folder.createdAt,
        updatedAt: folder.updatedAt,
      },
    });

  const handleAccessFile = (file: any) =>
    openAccessModal({
      type: 'file',
      data: {
        resourceId: file._id,
        resourceName: file.name,
        resourceType: 'file',
        createdBy: file.createdBy,
        updatedBy: file.updatedBy,
        mimeType: file.mimeType,
        fileSize: file.fileSize,
      },
    });

  const handleDownloadFolder = (folderId: string, folderName: string) =>
    dispatch(downloadFolder({ folderId, folderName }));

  return (
    <div className="min-h-screen w-full overflow-x-hidden">
      {/* Upload overlay */}

      <div className={`${isMobile ? 'px-3 py-3 w-full max-w-[430px] mx-auto' : 'px-6 py-6'} space-y-4 md:space-y-6`}>
        <FolderManagementHeader
          isMobile={isMobile}
          currentOrgName={currentOrgName}
          onCreateFile={() => setShowCreateFileModal(true)}
          onCreateFolder={() => setShowCreateModal(true)}
        />

        <FolderManagementNavBar
          isMobile={isMobile}
          isSuperAdmin={user?.role === 'super-admin'}
          orgId={orgId}
          organisaitons={organisaitons}
          breadcrumb={breadcrumb}
          onNavigateHome={handleNavigateHome}
          onNavigateToBreadcrumb={handleNavigateToBreadcrumb}
          onOrgChange={(value) => {
            dispatch(setCurrentOrgId(value));
            dispatch(resetNavigationToRoot());
            navigate(`/super-admin/folders?org=${value}`);
          }}
        />

        <FolderManagementToolbar
          isMobile={isMobile}
          searchText={searchText}
          setSearchText={setSearchText}
          searchFilter={searchFilter}
          setSearchFilter={setSearchFilter}
          selectedFilesCount={selectedFiles.length}
          onMoveFiles={openMoveFilesModal}
          onShowSeverity={handleShowSeverity}
          onUploadFile={handleUnifiedUpload}
          onUploadFolder={handleUnifiedUpload}
        />

        <div
          className={`bg-[#1a1a2e]/60 backdrop-blur-xl rounded-2xl border border-white/10 overflow-hidden transition-all duration-200 ${isDragging ? 'border-2 border-dashed border-white/10 bg-[#FF7619]/5' : ''
            }`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          {isMobile ? (
            <FolderMobileView
              filteredFolders={filteredFolders}
              filteredFiles={filteredFiles}
              selectedFiles={selectedFiles}
              onFolderClick={handleFolderDoubleClick}
              onFileClick={openFileView}
              onToggleFileSelection={(id) => dispatch(toggleFileSelection(id))}
              onEditFolder={openEditModal}
              onDeleteFolder={openDeleteModal}
              onMoveFolder={openMoveFolderModal}
              onAccessFolder={handleAccessFolder}
              onDownloadFolder={handleDownloadFolder}
              onEditFile={openEditFileModal}
              onDeleteFile={openDeleteFileModal}
              onShareFile={handleShareFile}
              onDownloadFile={handleDownload}
              onAccessFile={handleAccessFile}
              onPolicyShare={handlePolicyShare}
              onMoveFile={handleMoveFile}
              onShowFileSeverity={handleShowFileSeverity}
            />
          ) : (
            <FolderTable
              filteredFolders={filteredFolders}
              filteredFiles={filteredFiles}
              selectedFiles={selectedFiles}
              onFolderClick={handleFolderDoubleClick}
              onFileClick={openFileView}
              onToggleFileSelection={(id) => dispatch(toggleFileSelection(id))}
              onEditFolder={openEditModal}
              onDeleteFolder={openDeleteModal}
              onMoveFolder={openMoveFolderModal}
              onAccessFolder={handleAccessFolder}
              onDownloadFolder={handleDownloadFolder}
              onEditFile={openEditFileModal}
              onDeleteFile={openDeleteFileModal}
              onShareFile={handleShareFile}
              onPolicyShare={handlePolicyShare}
              onDownloadFile={handleDownload}
              onAccessFile={handleAccessFile}
              onMoveFile={handleMoveFile}
              onShowFileSeverity={handleShowFileSeverity}
            />
          )}
        </div>
      </div>

      {/* ─── Modals ─── */}

      <EditFolderModal
        open={showEditModal}
        folder={selectedFolder}
        onClose={() => { setShowEditModal(false); setSelectedFolder(null); }}
      />

      <CreateFolderModal
        open={showCreateModal}
        parentFolderId={currentFolderId}
        onClose={() => setShowCreateModal(false)}
      />

      {/* ── Create File Modal ── */}
      <Dialog
        open={showCreateFileModal}
        onOpenChange={(val: any) => {
          setShowCreateFileModal(val);
          setFileName('');
          setFileType('docx');
          setIsTemplate(false);
        }}
      >
        <DialogContent className="bg-[#1a1a2e] border-white/10 text-white max-w-md">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-white flex items-center gap-8">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center shadow-lg"
                style={{ backgroundColor: '#FF7619', boxShadow: '0 10px 15px -3px rgba(255, 118, 25, 0.3)' }}
              >
                <FilePlus2 className="w-5 h-5 text-white" />
              </div>
              Create New File
            </DialogTitle>
            <DialogDescription className="text-gray-400 mt-2">Add a new file</DialogDescription>
          </DialogHeader>

          <div className="space-y-5 py-4">
            {/* File Name */}
            <div>
              <Label htmlFor="fileName" className="text-gray-300 mb-2 block font-medium">
                File Name
              </Label>
              <Input
                id="fileName"
                value={fileName}
                onChange={(e: any) => setFileName(e.target.value)}
                placeholder="Enter file name"
                className="bg-white/5 border-white/10 text-white placeholder:text-gray-500 h-12 rounded-xl focus:border-[#FF7619]"
              />
              {alert && (
                <Alert variant="destructive" className="mb-4 mt-4 bg-indigo-200 text-black">
                  <AlertTitle>Duplicate File</AlertTitle>
                  <AlertDescription>{alert}</AlertDescription>
                </Alert>
              )}
            </div>

            {/* File Type */}
            <div>
              <Label className="text-gray-300 mb-3 block font-medium">File Type</Label>
              <div className="flex gap-3 w-full justify-around">
                {FILE_TYPES.map((type) => {
                  const Icon = type.icon;
                  const isActive = fileType === type.value;
                  return (
                    <button
                      key={type.value}
                      type="button"
                      onClick={() => setFileType(type.value)}
                      className={`w-[80px] h-[80px] rounded-xl flex flex-col items-center justify-center border transition-all p-2 ${isActive
                          ? 'border-orange-400 shadow-lg'
                          : 'bg-white/5 border-white/10 hover:border-[#FF7619]/60'
                        }`}
                    >
                      <Icon className={`w-5 h-5 ${isActive ? 'text-green-400' : 'text-gray-300'}`} />
                      <span className={`text-[10px] mt-1 ${isActive ? 'text-green-400' : 'text-gray-400'}`}>
                        {type.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* ── Template Toggle (super-admin + docx only) ── */}
            {user?.role === 'super-admin' && fileType === 'docx' && (
              <div className="flex items-center justify-between bg-white/5 border border-white/10 rounded-xl px-4 py-3">
                <div>
                  <p className="text-sm text-white font-medium">Mark as Org Template</p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    Auto-fills org name &amp; logo for each viewer
                  </p>
                </div>
                {/* Simple toggle button — no external dependency needed */}
                <button
                  type="button"
                  role="switch"
                  aria-checked={isTemplate}
                  onClick={() => setIsTemplate(!isTemplate)}
                  className={`relative w-11 h-6 rounded-full transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-[#FF7619]/50 ${isTemplate ? 'bg-[#FF7619]' : 'bg-white/20'
                    }`}
                >
                  <span
                    className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform duration-200 ${isTemplate ? 'translate-x-5' : 'translate-x-0'
                      }`}
                  />
                </button>
              </div>
            )}
          </div>

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setShowCreateFileModal(false);
                setFileName('');
                setFileType('docx');
                setIsTemplate(false);
              }}
              className="border-white/10 text-gray-400 hover:bg-white/10 hover:text-white h-12 px-6 rounded-xl"
            >
              Cancel
            </Button>
            <Button
              onClick={handleCreateFile}
              disabled={loading || !fileName.trim()}
              className="h-12 px-6 rounded-xl shadow-lg text-white font-semibold"
              style={{ backgroundColor: '#FF7619', boxShadow: '0 10px 15px -3px rgba(255, 118, 25, 0.3)' }}
            >
              {loading ? (
                <>
                  <Loader className="w-4 h-4 mr-2 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <FolderPlus className="w-4 h-4 mr-1" />
                  Create
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <SharePolicyModal
        loading={loading}
        selectedFile={selectedFile}
        setSelectedFile={setSelectedFile}
        setShowPolicyShareModal={setShowPolicyShareModal}
        showPolicyShareModal={showPolicyShareModal}
        orgId={orgId!}
      />

      <DeleteFolderModal
        open={showDeleteModal}
        folder={selectedFolder}
        onClose={() => { setShowDeleteModal(false); setSelectedFolder(null); }}
      />

      <MoveFilesModal
        open={showMoveFilesModal}
        selectedFiles={selectedFiles}
        selectedDestinationFolder={selectedDestinationFolder}
        setSelectedDestinationFolder={setSelectedDestinationFolder}
        rootFolderId={rootFolderId}
        currentFolderId={currentFolderId}
        onClose={() => setShowMoveFilesModal(false)}
      />

      <EditFileModal
        open={showEditFileModal}
        file={selectedFile}
        onClose={() => { setShowEditFileModal(false); setSelectedFile(null); }}
      />

      <MoveFolderModal
        open={showMoveFolderModal}
        folder={selectedFolder}
        rootFolderId={rootFolderId}
        selectedDestinationFolder={selectedDestinationFolder}
        setSelectedDestinationFolder={setSelectedDestinationFolder}
        onClose={() => {
          setShowMoveFolderModal(false);
          setSelectedFolder(null);
          setSelectedDestinationFolder(rootFolderId!);
        }}
      />

      <FileShareModal
        file={selectedFile}
        isOpen={showShareModal}
        onClose={() => setShowShareModal(false)}
      />

      <FileSeverityCategoryModal
        isOpen={showSeverityModal}
        onClose={() => setShowSeverityModal(false)}
        orgId={orgId}
        selectedFiles={selectedFiles}
      />

      <DeleteFileModal
        open={showDeleteFileModal}
        file={selectedFile}
        onClose={() => { setShowDeleteFileModal(false); setSelectedFile(null); }}
      />

      <MediaViewerDialog
        fileId={mediaFile?.id || null}
        fileName={mediaFile?.name}
        isOpen={showMediaViewer}
        onClose={() => {
          setShowMediaViewer(false);
          setMediaFile(null);
        }}
      />
    </div>
  );
}