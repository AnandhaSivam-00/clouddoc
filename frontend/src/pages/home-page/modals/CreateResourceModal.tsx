import { FC } from 'react'

import { FilePlus, FolderPlus, Loader, Upload } from 'lucide-react';

import {
    DialogHeader,
    DialogFooter,
    Dialog,
    DialogContent,
    DialogTitle,
    DialogDescription
} from '../../../components/ui/dialog';
import { Input } from '../../../components/ui/input';
import { Button } from '../../../components/ui/button';
import { Label } from "../../../components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../../../components/ui/tabs';
import { Alert, AlertDescription, AlertTitle } from '../../../components/ui/alert';

import { FILE_TYPES } from '../../folder-management/utils/folderManagementUtils';
import { HomeSelectedResourceType } from '../types';
import { useIsMobile } from '../../../components/ui/use-mobile';

interface Props {
    createResourceModalOpen: boolean;
    setCreateResourceModalOpen: (val: boolean) => void;
    selectedResource: HomeSelectedResourceType;
    folderName: string;
    setFolderName: (val: string) => void;
    fileName: string;
    setFileName: (val: string) => void;
    fileType: string;
    setFileType: (val: string) => void;
    handleCreateFolder: (id?: string | null) => void;
    handleCreateFile: (id?: string | null) => void;
    handleResourceUpload: (id: string | null, orgId: string | null, e: React.ChangeEvent<HTMLInputElement> | null) => Promise<void>;
    alert: string | null;
    loading: boolean;
}

const CreateResourceModal: FC<Props> = ({
    createResourceModalOpen,
    setCreateResourceModalOpen,
    selectedResource,
    folderName,
    setFolderName,
    fileName,
    setFileName,
    fileType,
    setFileType,
    handleCreateFolder,
    handleCreateFile,
    handleResourceUpload,
    alert,
    loading
}) => {
    const isMobile = useIsMobile();

    return (
        <Dialog open={createResourceModalOpen} onOpenChange={setCreateResourceModalOpen}>
            <DialogContent className={`bg-[#1a1a2e] border-white/10 text-white ${isMobile ? 'w-[calc(100vw-2rem)] max-w-sm p-4' : 'max-w-md p-6'}`}>
                <DialogHeader className={`${isMobile ? 'gap-2' : 'gap-3'}`}>
                    <DialogTitle className={`font-bold text-white flex items-center gap-3 ${isMobile ? 'text-lg' : 'text-2xl'}`}>
                        <div
                            className={`rounded-xl flex items-center justify-center shadow-lg ${isMobile ? 'w-8 h-8' : 'w-10 h-10'}`}
                            style={{
                                backgroundColor: '#FF7619',
                                boxShadow: '0 10px 15px -3px rgba(255, 118, 25, 0.3)',
                            }}
                        >
                            <FolderPlus className={`text-white ${isMobile ? 'w-4 h-4' : 'w-5 h-5'}`} />
                        </div>
                        Create New Resource
                    </DialogTitle>
                    <DialogDescription className={`text-gray-400 ${isMobile ? 'text-xs leading-relaxed' : 'text-sm'}`}>
                        Add a new File / Folder inside the {selectedResource.resourceName === null ? 'Root' : selectedResource.resourceName}
                    </DialogDescription>
                </DialogHeader>

                <Tabs defaultValue="new" className="w-full flex flex-col">
                    {/* Header */}
                    <div className="p-1 relative">
                        <div className="flex items-center gap-2 mb-4">
                            {/* Close button for mobile */}
                            <button
                                onClick={() => setCreateResourceModalOpen(false)}
                                className="sm:hidden absolute top-4 right-4 text-gray-400 hover:text-white transition-colors"
                                aria-label="Close notifications"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        <TabsList className="w-full bg-black/20 p-1 rounded-lg border border-white/5">
                            <TabsTrigger
                                value="file"
                                className="flex-1 rounded-lg! data-[state=active]:bg-[#FF7619] data-[state=active]:text-white! text-gray-400 hover:text-white transition-all duration-300 cursor-pointer"
                            >
                                File
                            </TabsTrigger>
                            <TabsTrigger
                                value="folder"
                                className="flex-1 rounded-lg! data-[state=active]:bg-[#FF7619] data-[state=active]:text-white! text-gray-400 hover:text-white transition-all duration-300 cursor-pointer"
                            >
                                Folder
                            </TabsTrigger>
                            <TabsTrigger
                                value="upload"
                                className="flex-1 rounded-lg! data-[state=active]:bg-[#FF7619] data-[state=active]:text-white! text-gray-400 hover:text-white transition-all duration-300 cursor-pointer"
                            >
                                Upload
                            </TabsTrigger>
                        </TabsList>
                    </div>

                    <TabsContent value="folder" className="m-0 min-h-[100px] transition-all duration-700 ease-in-out">
                        <div className={`space-y-4 py-4 overflow-y-auto max-h-[60vh] ${isMobile ? 'px-0' : ''}`}>
                            <div>
                                <Label htmlFor="folderName" className={`text-gray-300 mb-2 block font-medium ${isMobile ? 'text-xs' : 'text-sm'}`}>
                                    Folder Name
                                </Label>
                                <Input
                                    id="folderName"
                                    value={folderName}
                                    onChange={(e: any) => setFolderName(e.target.value)}
                                    placeholder="Enter folder name"
                                    className={`bg-white/5 border-white/10 text-white placeholder:text-gray-500 rounded-xl focus:border-[#FF7619] ${isMobile ? 'h-9 text-xs px-3' : 'h-12 px-4'}`}
                                />
                            </div>
                        </div>
                        <DialogFooter className={`gap-2 flex-col-reverse sm:flex-row ${isMobile ? 'mt-4' : 'mt-6'}`}>
                            <Button
                                variant="outline"
                                onClick={() => setCreateResourceModalOpen(false)}
                                className={`cursor-pointer border-white/10 text-gray-400 hover:bg-white/10 hover:text-white rounded-xl ${isMobile ? 'h-9 px-4 text-xs' : 'h-12 px-6'}`}
                            >
                                Cancel
                            </Button>
                            <Button
                                onClick={() => handleCreateFolder(selectedResource.resourceId)}
                                disabled={loading}
                                className={`cursor-pointer rounded-xl shadow-lg text-white font-semibold ${isMobile ? 'h-9 px-4 text-xs' : 'h-12 px-6'}`}
                                style={{
                                    backgroundColor: '#FF7619',
                                    boxShadow: '0 10px 15px -3px rgba(255, 118, 25, 0.3)',
                                }}
                            >
                                {loading ? (
                                    <>
                                        <Loader className={`mr-2 animate-spin ${isMobile ? 'w-3 h-3' : 'w-4 h-4'}`} />
                                        Creating...
                                    </>
                                ) : (
                                    <>
                                        <FolderPlus className={`mr-2 ${isMobile ? 'w-3 h-3' : 'w-4 h-4'}`} />
                                        Create Folder
                                    </>
                                )}
                            </Button>
                        </DialogFooter>
                    </TabsContent>

                    <TabsContent value="file" className="m-0 min-h-[100px] transition-all duration-700 ease-in-out">
                        <div className={`space-y-5 py-4 ${isMobile ? 'px-0' : ''}`}>
                            <div>
                                <Label htmlFor="folderName" className="text-gray-300 mb-2 block font-medium">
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
                        </div>
                        <DialogFooter className={`gap-2 flex-col-reverse sm:flex-row ${isMobile ? 'mt-4' : 'mt-6'}`}>
                            <Button
                                variant="outline"
                                onClick={() => setCreateResourceModalOpen(false)}
                                className={`cursor-pointer border-white/10 text-gray-400 hover:bg-white/10 hover:text-white rounded-xl ${isMobile ? 'h-9 px-4 text-xs' : 'h-12 px-6'}`}
                            >
                                Cancel
                            </Button>
                            <Button
                                onClick={() => handleCreateFile(selectedResource.resourceId)}
                                disabled={loading}
                                className={`cursor-pointer rounded-xl shadow-lg text-white font-semibold ${isMobile ? 'h-9 px-4 text-xs' : 'h-12 px-6'}`}
                                style={{
                                    backgroundColor: '#FF7619',
                                    boxShadow: '0 10px 15px -3px rgba(255, 118, 25, 0.3)',
                                }}
                            >
                                {loading ? (
                                    <>
                                        <Loader className={`mr-2 animate-spin ${isMobile ? 'w-3 h-3' : 'w-4 h-4'}`} />
                                        Creating...
                                    </>
                                ) : (
                                    <>
                                        <FilePlus className={`mr-2 ${isMobile ? 'w-3 h-3' : 'w-4 h-4'}`} />
                                        Create File
                                    </>
                                )}
                            </Button>
                        </DialogFooter>
                    </TabsContent>
                    <TabsContent value="upload" className="m-0 min-h-[100px] transition-all duration-700 ease-in-out flex items-center justify-center">
                        <div className="flex flex-row justify-center items-center gap-2 md:gap-4! mx-auto px-2 h-[20vh]">
                            <input
                                id="fileUpload"
                                type="file"
                                multiple
                                onChange={(e) => {
                                    handleResourceUpload(selectedResource.resourceId, selectedResource.orgId, e);
                                    setCreateResourceModalOpen(false);
                                }}
                                className="hidden"
                            />
                            <input
                                id="folderUpload"
                                type="file"
                                multiple
                                {...({ webkitdirectory: '', directory: '' } as any)}
                                onChange={(e) => {
                                    handleResourceUpload(selectedResource.resourceId, selectedResource.orgId, e);
                                    setCreateResourceModalOpen(false);
                                }}
                                className="hidden"
                            />

                            <label htmlFor="fileUpload" className="cursor-pointer">
                                <div
                                    className={`${isMobile ? 'h-8 px-2 text-xs' : 'h-10 px-4 text-sm'} rounded-lg text-white font-medium flex items-center justify-center`}
                                    style={{ backgroundColor: '#FF7619', boxShadow: '0 4px 10px -2px rgba(255, 118, 25, 0.3)' }}
                                >
                                    <Upload className={`${isMobile ? 'w-3 h-3 mr-1' : 'w-4 h-4 mr-2'}`} />
                                    {isMobile ? 'File' : 'Upload File'}
                                </div>
                            </label>

                            <label htmlFor="folderUpload" className="cursor-pointer">
                                <div
                                    className={`${isMobile ? 'h-8 px-2 text-xs' : 'h-10 w-40 px-4 text-sm'} rounded-lg text-white font-medium flex items-center justify-center`}
                                    style={{ backgroundColor: '#FF7619', boxShadow: '0 4px 10px -2px rgba(255, 118, 25, 0.3)' }}
                                >
                                    <Upload className={`${isMobile ? 'w-3 h-3 mr-1' : 'w-5! h-6 mr-2'}`} />
                                    {isMobile ? 'Folder' : 'Upload Folder'}
                                </div>
                            </label>
                        </div>
                    </TabsContent>
                </Tabs>
            </DialogContent>
        </Dialog>
    )
}

export default CreateResourceModal