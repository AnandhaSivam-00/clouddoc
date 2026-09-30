import React, { FC, useEffect, useState } from 'react'
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '../../../components/ui/drawer'
import { Check, ChevronDown, FileHeart, Filter, Search, Trash } from 'lucide-react'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../../../components/ui/dropdown-menu'
import { cn } from '../../../components/ui/utils'
import { Button } from '../../../components/ui/button'
import { Badge } from '../../../components/ui/badge'
import { PolicyState, SharedPolicyDetails } from '../../../features/policy-file-sharing/policyType'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../../../components/ui/dialog'
import { useAppDispatch } from '../../../hooks/redux-hooks'
import { deleteSharedPolicyFiles, getSharedPolicyFileDetails, getSharedPolicyFileStats } from '../../../features/policy-file-sharing/policyApi'
import { toast } from '../../../components/ui/sonner'
import { errorToastStyle, successToastStyle } from '../../../utils/toastBgColors'
import Pagination from '../../../components/ui/pagination'
import CustomLoadingSpinner from '../../../components/CustomLoadingSpinner'

type FileDetailsProps = {
    showDrawer: boolean,
    setShowDrawer: React.Dispatch<React.SetStateAction<boolean>>,
    detailsLoading: boolean,
    sharedPolicyFileSDetails: PolicyState["data"]["fileDetails"],
    orgId: string,
    selectedfileId: string
}
export type Status = "all" | "shared" | "agreed" | "disagreed"

const FileDetails: FC<FileDetailsProps> = (props) => {
    const [limit, setLimit] = useState(10)
    const [page, setPage] = useState(1)
    const [status, setStatus] = useState<Status>("all")
    const [selectedFiles, setSelectedFiles] = useState<SharedPolicyDetails[]>([])

    const [showDeleteModal, setShowDeleteModal] = useState(false)
   

    const { setShowDrawer, showDrawer, detailsLoading, sharedPolicyFileSDetails, orgId, selectedfileId } = props

    const dispatch = useAppDispatch()

    useEffect(() => {
        if (showDrawer && selectedfileId) {
            getDetails()
        }
    }, [showDrawer, selectedfileId, page, limit, status])

    const getDetails = async () => {
        const res = await dispatch(
            getSharedPolicyFileDetails({
                orgId,
                fileId: selectedfileId,
                page,
                limit,
                status,
            })
        )

        if (getSharedPolicyFileDetails.fulfilled.match(res)) {
            console.log(sharedPolicyFileSDetails)
        }

        if (getSharedPolicyFileDetails.rejected.match(res)) {
            toast.error(res.payload, errorToastStyle)
        }
    }

    const handleDelete = async () => {
        const deleteFileIds = selectedFiles.map(file => file._id)
        const res = await dispatch(deleteSharedPolicyFiles({ orgId: selectedFiles[0].orgId, files: deleteFileIds }))
        if (deleteSharedPolicyFiles.fulfilled.match(res)) {
            setSelectedFiles([])
            setShowDeleteModal(false)
            await dispatch(getSharedPolicyFileStats({ orgId: orgId, page: 1, limit: 10 }))
            toast.success(res.payload.message, successToastStyle)
        }
        if (deleteSharedPolicyFiles.rejected.match(res)) {
            toast.success(res.payload, errorToastStyle)
        }
    }

    const isSelected = (file: SharedPolicyDetails) =>
        selectedFiles.some(f => f._id === file._id)

    const handleSelectFile = (file: SharedPolicyDetails) => {
        if (isSelected(file)) {
            setSelectedFiles(prev => prev.filter(f => f._id !== file._id))
        } else {
            setSelectedFiles(prev => [...prev, file])
        }
    }

    const handleSelectAll = () => {
        if (!sharedPolicyFileSDetails.data) return

        if (selectedFiles.length === sharedPolicyFileSDetails.data.length) {
            setSelectedFiles([])
        } else {
            setSelectedFiles(sharedPolicyFileSDetails.data)
        }
    }

    return (
        <Drawer open={showDrawer} onOpenChange={(open: boolean) => {
            setShowDrawer(open)
        }} direction="right" >
            <DrawerContent className="w-[1200px] max-w-[95vw] bg-gradient-to-br from-[#0f0f1e] via-[#121226] to-[#1a1a35] border-white/10 text-white">

                <div className="h-full overflow-y-auto p-2">
                    <DrawerHeader className="px-0 pb-6 border-b border-white/10">
                        <DrawerTitle className="text-3xl font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
                            Shared Policy File Details
                        </DrawerTitle>
                        <DrawerDescription className="text-gray-400 mt-2 text-base">
                            You can see all the Details.
                        </DrawerDescription>
                    </DrawerHeader>
                    <div className="relative bg-[#1a1a2e]/60 backdrop-blur-xl rounded-3xl p-6 border border-white/10">
                        <div className="flex items-center justify-between mb-6">
                            <h3 className="text-white text-lg">Shared Policy Files</h3>

                            <div className="flex gap-2 items-center">
                                <div>
                                    {selectedFiles.length > 0 && (
                                        <Button
                                            size="icon"
                                            variant="ghost"
                                            onClick={() => setShowDeleteModal(true)}
                                            className="text-red-400 hover:bg-red-500/20"
                                        >
                                            <Trash className="w-5 h-5" />
                                        </Button>
                                    )}

                                </div>
                                <div>
                                    <DropdownMenu>
                                        <DropdownMenuTrigger
                                            className=" h-8 px-3 bg-[#1a1a2e]/60 border border-white/10 text-white rounded-lg flex items-center gap-2 text-sm hover:bg-white/5"
                                        >
                                            <Filter className='w-4' /> {status}
                                            <ChevronDown className="w-3.5 h-3.5 opacity-60" />
                                        </DropdownMenuTrigger>

                                        <DropdownMenuContent
                                            align="start"
                                            className=" bg-[#1a1a2e] border border-white/10 text-white min-w-[80px] max-h-[220px] overflow-y-auto light-scrollbar"
                                        >
                                            {["all", "shared", "agreed", "disagreed"].map((value) => (
                                                <DropdownMenuItem
                                                    key={value}
                                                    onClick={() => {
                                                        setStatus(value as Status);
                                                        setPage(1); // reset page
                                                    }}
                                                    className={cn(
                                                        "cursor-pointer text-sm",
                                                        status === value && "bg-white/10 text-orange-400"
                                                    )}
                                                >
                                                    {value}
                                                    {status === value && (
                                                        <Check className="ml-auto w-4 h-4" />
                                                    )}
                                                </DropdownMenuItem>
                                            ))}
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </div>
                                <div>
                                    <DropdownMenu>
                                        <DropdownMenuTrigger
                                            className=" h-8 px-3 bg-[#1a1a2e]/60 border border-white/10 text-white rounded-lg flex items-center gap-2 text-sm hover:bg-white/5"
                                        >
                                            limit {limit}
                                            <ChevronDown className="w-3.5 h-3.5 opacity-60" />
                                        </DropdownMenuTrigger>

                                        <DropdownMenuContent
                                            align="start"
                                            className=" bg-[#1a1a2e] border border-white/10 text-white min-w-[80px] max-h-[220px] overflow-y-auto light-scrollbar"
                                        >
                                            {[5, 10, 20].map((value) => (
                                                <DropdownMenuItem
                                                    key={value}
                                                    onClick={() => {
                                                        setLimit(value);
                                                        setPage(1); // reset page
                                                    }}
                                                    className={cn(
                                                        "cursor-pointer text-sm",
                                                        limit === value && "bg-white/10 text-orange-400"
                                                    )}
                                                >
                                                    {value}
                                                    {limit === value && (
                                                        <Check className="ml-auto w-4 h-4" />
                                                    )}
                                                </DropdownMenuItem>
                                            ))}
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </div>
                            </div>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead>

                                    <tr className="border-b border-white/5">
                                        <th className="text-left py-3 px-4 text-sm text-gray-400">
                                            <input
                                                type="checkbox"
                                                checked={
                                                    sharedPolicyFileSDetails.data?.length > 0 &&
                                                    selectedFiles.length === sharedPolicyFileSDetails.data.length
                                                }
                                                onChange={handleSelectAll}
                                                className="w-4 h-4 accent-purple-500"
                                            />
                                        </th>
                                        <th className="text-left py-3 px-4 text-sm text-gray-400">File Name</th>
                                        <th className="text-left py-3 px-4 text-sm text-gray-400">File Type</th>
                                        <th className="text-left py-3 px-4 text-sm text-gray-400">Email</th>
                                        <th className="text-left py-3 px-4 text-sm text-gray-400">SharedBy</th>
                                        <th className="text-left py-3 px-4 text-sm text-gray-400">Status</th>
                                        <th className="text-left py-3 px-4 text-sm text-gray-400">ExpiresAt</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <CustomLoadingSpinner
                                        isTable={true}
                                        loading={detailsLoading}
                                        tableRowLength={6}
                                    />

                                    {!detailsLoading && sharedPolicyFileSDetails.data?.length === 0 && (
                                        <tr className='w-full'>
                                            <td colSpan={7} className="py-10 w-full">
                                                <div className="text-center flex flex-col w-full items-center justify-cente">
                                                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-gray-500/20 to-gray-600/20 flex items-center justify-center mx-auto mb-4">
                                                        <Search className="w-8 h-8 text-gray-400" />
                                                    </div>
                                                    <h3 className="text-lg font-semibold text-white">
                                                        No Shared Files Found
                                                    </h3>
                                                </div>
                                            </td>
                                        </tr>
                                    )}
                                    {!detailsLoading &&
                                        sharedPolicyFileSDetails.data?.length > 0 &&
                                        sharedPolicyFileSDetails.data.map((file, index) => (
                                            <tr
                                                key={index}
                                                className="border-b border-white/5 hover:bg-white/5 transition-colors"
                                            >


                                                <td className="py-3 px-4">
                                                    <input
                                                        type="checkbox"
                                                        checked={isSelected(file)}
                                                        onChange={() => handleSelectFile(file)}
                                                        className="w-4 h-4 accent-purple-500"
                                                    />
                                                </td>

                                                <td className="py-3 px-4 flex gap-1 items-center"
                                               
                                                >

                                                    <FileHeart className="w-4 h-4 text-green-500 animate-pulse" />
                                                    <span className="text-white text-sm">{file.fileName}</span>

                                                </td>

                                                <td className="py-3 px-4 text-gray-400 text-sm">
                                                    {file.fileType}
                                                </td>
                                                <td className="py-3 px-4 text-gray-400 text-sm ">
                                                    {file.email}
                                                </td>
                                                <td className="py-3 px-4 text-gray-400 text-sm ">
                                                    {file.sharedBy}
                                                </td>
                                                <td className="py-3 px-4 text-gray-400 text-sm ">
                                                    <Badge className={`${file.status === "shared" ? "bg-blue-400" : file.status === "agreed" ? "bg-green-500" : "bg-red-400"}`}>
                                                        {file.status}
                                                    </Badge>
                                                </td>
                                                <td className="py-3 px-4 text-gray-400 text-sm ">
                                                    {new Date(file.expiresAt).toLocaleString()}
                                                </td>
                                            </tr>
                                        ))}
                                </tbody>
                            </table>
                            
                            <Pagination currentPage={page} onPageChange={setPage} totalPages={sharedPolicyFileSDetails.pagination.totalPages} className='m-2'/>
                        </div>
                    </div>

                </div>
            </DrawerContent>
            <Dialog open={showDeleteModal} onOpenChange={setShowDeleteModal}>
                <DialogContent className="bg-[#1a1a2e] border-white/10 text-white">
                    <DialogHeader>
                        <DialogTitle>Delete User</DialogTitle>
                        <DialogDescription className="text-gray-400">
                            Are you sure you want to delete? This action cannot be undone.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setShowDeleteModal(false)}
                            className="border-white/10 text-gray-400 hover:bg-white/10"
                        >
                            Cancel
                        </Button>
                        <Button onClick={() => handleDelete()} className="bg-red-500 hover:bg-red-600">
                            Delete
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

        </Drawer>
    )
}

export default FileDetails