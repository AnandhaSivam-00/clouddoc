import React, { useEffect, useState } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../../../components/ui/dialog'
import { Button } from '../../../components/ui/button'
import { Admin } from '../../../features/super-admin/admin/adminTypes'
import { useAppDispatch } from '../../../hooks/redux-hooks'
import { deleteAdmin } from '../../../features/super-admin/admin/adminApi'
import { toast } from '../../../components/ui/sonner'
import { errorToastStyle, successToastStyle } from '../../../utils/toastBgColors'
import { deleteUser } from '../../../features/super-admin/user/userApi'
import { AlertTriangle, ArrowRightLeft, Trash2 } from 'lucide-react'

type DeleteAdminProps = {
    showDeleteModal: boolean
    setShowDeleteModal: React.Dispatch<React.SetStateAction<boolean>>
    selectedAdmin: Admin | null,
    setSelectedAdmin:React.Dispatch<React.SetStateAction<Admin | null>>
}

type DeletionType = "hard" | "transfer" | null

const DeleteAdmin = (props: DeleteAdminProps) => {
    const { selectedAdmin, setShowDeleteModal, showDeleteModal,setSelectedAdmin} = props

    const dispatch = useAppDispatch()
    const [deletionType, setDeletionType] = useState<DeletionType>(null)
    const [loading, setLoading] = useState(false)

    const handleClose = () => {
        setShowDeleteModal(false)
        setSelectedAdmin(null)
        setDeletionType(null)
    }

    useEffect(() => {
        setDeletionType(null)
    }, [selectedAdmin])

    const handleDeleteAdmin = async () => {

        if (!selectedAdmin || !deletionType) return

        setLoading(true)
        const isDeleted = await dispatch(deleteUser({ id: selectedAdmin._id, deletionType }))
        setLoading(false)

        if (deleteUser.fulfilled.match(isDeleted)) {
            toast.success(isDeleted.payload.message, successToastStyle)
        }
        if (deleteUser.rejected.match(isDeleted)) {
            toast.error(isDeleted.payload, errorToastStyle)
        }

        handleClose()
    };

    const userName = selectedAdmin
        ? `${selectedAdmin.title} ${selectedAdmin.firstName} ${selectedAdmin.lastName}`
        : ''

    return (
        <Dialog open={showDeleteModal} onOpenChange={handleClose}>
            <DialogContent className="bg-[#1a1a2e] border-white/10 text-white max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-white">
                        <AlertTriangle className="w-5 h-5 text-red-400" />
                        Delete User
                    </DialogTitle>
                    <DialogDescription className="text-gray-400">
                        You are about to delete <span className="text-white font-medium">"{userName}"</span>. Choose how to handle their resources.
                    </DialogDescription>
                </DialogHeader>

                {/* Options */}
                {/* Options */}
<div className="flex flex-col gap-3 py-2">
    {/* Hard Delete Option — always shown */}
    <button
        onClick={() => setDeletionType("hard")}
        className={`w-full text-left p-4 rounded-xl border transition-all ${
            deletionType === "hard"
                ? "border-red-500 bg-red-500/10"
                : "border-white/10 bg-white/5 hover:bg-white/10"
        }`}
    >
        <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${deletionType === "hard" ? "bg-red-500/20" : "bg-white/10"}`}>
                <Trash2 className={`w-4 h-4 ${deletionType === "hard" ? "text-red-400" : "text-gray-400"}`} />
            </div>
            <div>
                <p className={`font-medium text-sm ${deletionType === "hard" ? "text-red-400" : "text-white"}`}>
                    Hard Delete Everything
                </p>
                <p className="text-gray-400 text-xs mt-0.5">
                    Permanently deletes the user and all their files, folders and permissions.
                </p>
            </div>
        </div>
    </button>

        <button
            onClick={() => setDeletionType("transfer")}
            className={`w-full text-left p-4 rounded-xl border transition-all ${
                deletionType === "transfer"
                    ? "border-blue-500 bg-blue-500/10"
                    : "border-white/10 bg-white/5 hover:bg-white/10"
            }`}
        >
            <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg ${deletionType === "transfer" ? "bg-blue-500/20" : "bg-white/10"}`}>
                    <ArrowRightLeft className={`w-4 h-4 ${deletionType === "transfer" ? "text-blue-400" : "text-gray-400"}`} />
                </div>
                <div>
                    <p className={`font-medium text-sm ${deletionType === "transfer" ? "text-blue-400" : "text-white"}`}>
                        Transfer & Delete
                    </p>
                    <p className="text-gray-400 text-xs mt-0.5">
                        Shared resources transfer to you. Unused resources are permanently deleted.
                    </p>
                </div>
            </div>
        </button>
</div>

                <DialogFooter className="gap-2">
                    <Button
                        variant="outline"
                        onClick={handleClose}
                        disabled={loading}
                        className="border-white/10 text-gray-400 hover:bg-white/10"
                    >
                        Cancel
                    </Button>
                    <Button
                        onClick={handleDeleteAdmin}
                        disabled={!deletionType || loading}
                        className={`${
                            deletionType === "hard"
                                ? "bg-red-500 hover:bg-red-600"
                                : deletionType === "transfer"
                                ? "bg-blue-500 hover:bg-blue-600"
                                : "bg-gray-600 cursor-not-allowed"
                        } transition-colors`}
                    >
                        {loading
                            ? "Processing..."
                            : deletionType === "hard"
                            ? "Hard Delete"
                            : deletionType === "transfer"
                            ? "Transfer & Delete"
                            : "Select an option"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

export default DeleteAdmin