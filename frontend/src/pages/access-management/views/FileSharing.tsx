import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom';

import { Files, Filter, Search, Trash } from 'lucide-react';

import { toast } from '../../../components/ui/sonner';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../components/ui/select';
import { useIsMobile } from '../../../components/ui/use-mobile';

import { useAppDispatch, useAppSelector } from '../../../hooks/redux-hooks';

import { authUser, selectedOrg } from '../../../features/auth/authSlice';
import { dashboardSharedFiles } from '../../../features/dashboard/dashboardSlice';

import { RecentSharedItem } from '../../../features/dashboard/dashboardTypes';
import { getSharedFiles, removeSharedFile } from '../../../features/dashboard/dashboardApi';

import { successToastStyle } from '../../../utils/toastBgColors';
import CustomLoadingSpinner from '../../../components/CustomLoadingSpinner';
import NoDataFound from '../../../components/NoDataFound';
import DeleteSharedFile from '../modals/DeleteSharedFile';



const FileSharing = () => {
    const user = useAppSelector(authUser);
    const isMobile = useIsMobile();
    const navigate = useNavigate()
    const dispatch = useAppDispatch()

    const selectedOrgId = useAppSelector(selectedOrg);
    const [showDeleteModal, setShowDeleteModal] = useState(false)
    const [selectedFile, setSelectedFile] = useState<RecentSharedItem | null>(null)

    const handleDeleteClick = (file: RecentSharedItem) => {
        setSelectedFile(file)
        setShowDeleteModal(true)
    }


    const confirmDeleteSharedFile = async (file: RecentSharedItem) => {
        const res = await dispatch(removeSharedFile({ fileId: file.fileId, userId: file.userId }))
        if (removeSharedFile.fulfilled.match(res)) {
            toast.success("Removed", successToastStyle)
            dispatch(getSharedFiles({ orgId: selectedOrgId === null ? undefined : selectedOrgId }))
        }
    }

    const { data: sharedFiles, loading: sharedFilesLoading } = useAppSelector(dashboardSharedFiles);
    const [selectedUserInSharedFile, setSelectedUserInSharedFile] = useState("all")
    const [sharedWiths, setSharedWiths] = useState<string[]>([])

    useEffect(() => {

        dispatch(getSharedFiles({ orgId: selectedOrgId ?? undefined }))

        if (sharedFiles) {
            const uniqueUsers = Array.from(
                new Set(sharedFiles.map(file => file.sharedWith))
            )
            setSharedWiths(uniqueUsers)
        }
    }, [selectedOrgId]);

    const filteredSharedFiles = sharedFiles?.filter(file => {
        return (
            selectedUserInSharedFile === "all" ||
            file.sharedWith === selectedUserInSharedFile
        )
    });

    const openFileView = (file: any) => {
        navigate(`/file-view/${file.fileId}`, {
            state: {
                fileName: file.fileName,
                documentType: file.fileType,
                sharedFile: false
            },
        });
    };

    const deleteSharedFile = async (file: RecentSharedItem) => {
        const res = await dispatch(removeSharedFile({ fileId: file.fileId, userId: file.userId }))

        if (removeSharedFile.fulfilled.match(res)) {
            toast.success("Removed", successToastStyle)
            dispatch(getSharedFiles({ orgId: selectedOrgId === null ? undefined : selectedOrgId }))
        }
    }

    return (
        <>
            {isMobile ? (
                <div className="space-y-5 overflow-x-hidden">
                    {/* Share Activity - Mobile Card View */}
                    <div className="relative group">
                        <div className="relative bg-[#1a1a2e] rounded-2xl p-4 border border-white/10">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-white text-base font-medium">Share Activity <span className="text-xs">last 2 weeks</span></h3>
                                <Select value={selectedUserInSharedFile} onValueChange={setSelectedUserInSharedFile}>
                                    <SelectTrigger className="bg-[#1a1a2e] border-white/10 text-white text-sm h-8 w-24">
                                        <Filter className="w-3 h-3" />
                                        <SelectValue placeholder="All" />
                                    </SelectTrigger>
                                    <SelectContent className="bg-[#1a1a2e] border-white/10 text-white">
                                        <SelectItem value="all">All</SelectItem>
                                        {sharedWiths?.map((name) => (
                                            <SelectItem value={name} key={name} className="text-white">{name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-3">
                                {sharedFilesLoading && (
                                    <>
                                        {Array.from({ length: 3 }).map((_, i) => (
                                            <div key={i} className="bg-white/5 rounded-lg p-3 animate-pulse">
                                                <div className="h-4 bg-white/10 rounded mb-2"></div>
                                                <div className="h-3 bg-white/10 rounded w-2/3"></div>
                                            </div>
                                        ))}
                                    </>
                                )}

                                {!sharedFilesLoading && filteredSharedFiles?.length === 0 && (
                                    <div className="text-center py-6">
                                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-gray-500/20 to-gray-600/20 flex items-center justify-center mx-auto mb-3">
                                            <Search className="w-6 h-6 text-gray-400" />
                                        </div>
                                        <h3 className="text-sm font-medium text-white">No Shared Files Found</h3>
                                    </div>
                                )}

                                {!sharedFilesLoading && filteredSharedFiles?.length > 0 && filteredSharedFiles.slice(0, 3).map((file, index) => (
                                    <div
                                        key={index}
                                        className="bg-white/5 rounded-lg p-3 border border-white/5 hover:bg-white/10 transition-colors"
                                    >
                                        <div className="flex items-start justify-between gap-2 mb-2">
                                            <div
                                                className="flex items-center gap-2 flex-1 min-w-0 cursor-pointer"
                                                onClick={() => openFileView(file)}
                                            >
                                                <Files className="w-4 h-4 text-white shrink-0" />
                                                <div className="min-w-0 flex-1">
                                                    <p className="text-white text-sm font-medium truncate">{file.fileName}</p>
                                                    <p className="text-gray-400 text-xs truncate">Shared: {file.sharedWith}</p>
                                                </div>
                                            </div>
                                            <button
                                                onClick={() => deleteSharedFile(file)}
                                                className="text-red-400 hover:text-red-300 shrink-0"
                                            >
                                                <Trash className="w-4 h-4" />
                                            </button>
                                        </div>
                                        <div className="flex items-center justify-between text-xs">
                                            <span className="text-yellow-400 truncate">
                                                Exp: {new Date(file.expiresAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                                            </span>
                                            <span className="text-green-400 shrink-0 ml-2">Active</span>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {!sharedFilesLoading && filteredSharedFiles?.length > 3 && (
                                <div className="mt-3 text-center">
                                    <button className="text-xs text-gray-400 hover:text-white transition-colors">
                                        View all {filteredSharedFiles.length} files
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            ) : (
                <div className="w-full h-full relative group">
                    <div className="relative bg-[#1a1a2e] rounded-3xl p-6 border border-white/10">
                        <div className="flex items-center justify-between mb-6">
                            <h3 className="text-white text-lg">Share Activity <span className="text-xs">last 2 weeks</span></h3>
                            <div className="flex gap-2">
                                <Select value={selectedUserInSharedFile} onValueChange={setSelectedUserInSharedFile} >
                                    <SelectTrigger className="bg-[#1a1a2e] border-white/10 text-white w-[180px]">
                                        <Filter className="w-4 h-4 mr-2" />
                                        <SelectValue placeholder="Filter by User" />
                                    </SelectTrigger>
                                    <SelectContent className="bg-[#1a1a2e] border-white/10 text-white">
                                        <SelectItem value="all">All</SelectItem>
                                        {sharedWiths?.map((name) => (
                                            <SelectItem value={name} key={name} className="text-white">{name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="min-w-full w-full">
                                <thead>
                                    <tr className="border-b border-white/5">
                                        <th className="text-left py-3 px-4 text-sm text-gray-400">File Name</th>
                                        <th className="text-left py-3 px-4 text-sm text-gray-400">Shared With</th>
                                        <th className="text-left py-3 px-4 text-sm text-gray-400">Shared By</th>
                                        <th className="text-left py-3 px-4 text-sm text-gray-400">Expires</th>
                                        <th className="text-left py-3 px-4 text-sm text-gray-400">Status</th>
                                        <th className="text-left py-3 px-4 text-sm text-gray-400">Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <CustomLoadingSpinner
                                        isTable={true}
                                        loading={sharedFilesLoading}
                                        tableRowLength={5}
                                    />
                                    <NoDataFound
                                        isTable={true}
                                        dataLength={filteredSharedFiles?.length}
                                        loading={sharedFilesLoading}
                                        customText="Oops... No Resources Found!"
                                    />

                                    {!sharedFilesLoading &&
                                        filteredSharedFiles?.length > 0 &&
                                        filteredSharedFiles.map((file, index) => (
                                            <tr
                                                key={index}
                                                className="border-b border-white/5 hover:bg-white/5 transition-colors"
                                            >
                                                <td className="py-4 px-4">
                                                    <div
                                                        className="flex items-center gap-3 cursor-pointer"
                                                        onClick={() => openFileView(file)}
                                                    >
                                                        <Files className="w-4 h-4 text-white" />
                                                        <span className="text-white text-sm">{file.fileName}</span>
                                                    </div>
                                                </td>

                                                <td className="py-4 px-4 text-gray-400 text-sm">
                                                    {file.sharedWith}
                                                </td>
                                                <td className="py-4 px-4 text-gray-400 text-sm">
                                                    {file.sharedByName}
                                                </td>

                                                <td className="py-4 px-4 text-yellow-400 text-sm">
                                                    {new Date(file.expiresAt).toDateString()}
                                                </td>

                                                <td className="py-4 px-4 text-green-400 text-sm">
                                                    Active
                                                </td>

                                                <td
                                                    className="py-4 px-5 text-red-400 cursor-pointer"
                                                    onClick={() => handleDeleteClick(file)}
                                                >
                                                    <Trash className="h-5" />
                                                </td>
                                            </tr>
                                        ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            <DeleteSharedFile
                showDeleteModal={showDeleteModal}
                setShowDeleteModal={setShowDeleteModal}
                selectedFile={selectedFile}
                setSelectedFile={setSelectedFile}
                onConfirm={confirmDeleteSharedFile}
            />
        </>
    )
}

export default FileSharing