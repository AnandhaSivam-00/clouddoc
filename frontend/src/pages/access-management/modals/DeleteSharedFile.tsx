import React, { useState } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../../../components/ui/dialog'
import { Button } from '../../../components/ui/button'
import { AlertTriangle, Trash2 } from 'lucide-react'
import { RecentSharedItem } from '../../../features/dashboard/dashboardTypes'

type Props = {
    showDeleteModal: boolean
    setShowDeleteModal: React.Dispatch<React.SetStateAction<boolean>>
    selectedFile: RecentSharedItem | null
    setSelectedFile: React.Dispatch<React.SetStateAction<RecentSharedItem | null>>
    onConfirm: (file: RecentSharedItem) => Promise<void>
}

const DeleteSharedFile = ({ showDeleteModal, setShowDeleteModal, selectedFile, setSelectedFile, onConfirm }: Props) => {
    const [loading, setLoading] = useState(false)

    const handleClose = () => {
        setShowDeleteModal(false)
        setSelectedFile(null)
    }

    const handleDelete = async () => {
        if (!selectedFile) return
        setLoading(true)
        await onConfirm(selectedFile)
        setLoading(false)
        handleClose()
    }

    return (
        <Dialog open={showDeleteModal} onOpenChange={handleClose}>
            <DialogContent className="bg-[#1a1a2e] border-white/10 text-white max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-white">
                        <AlertTriangle className="w-5 h-5 text-red-400" />
                        Delete Shared File
                    </DialogTitle>
                    <DialogDescription className="text-gray-400">
                        Are you sure you want to remove{' '}
                        <span className="text-white font-medium">"{selectedFile?.fileName}"</span>{' '}
                        from shared files? This action cannot be undone.
                    </DialogDescription>
                </DialogHeader>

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
                        onClick={handleDelete}
                        disabled={loading}
                        className="bg-red-500 hover:bg-red-600 transition-colors"
                    >
                        <Trash2 className="w-4 h-4 mr-2" />
                        {loading ? "Deleting..." : "Delete"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

export default DeleteSharedFile