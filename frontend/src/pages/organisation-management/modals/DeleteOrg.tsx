import React from 'react'
import { Button } from '../../../components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../../../components/ui/dialog'
import { toast } from '../../../components/ui/sonner'
import { deleteOrganisation } from '../../../features/super-admin/organisation/organisationApi'
import { Organisation } from '../../../features/super-admin/organisation/organisationTypes'
import { useAppDispatch } from '../../../hooks/redux-hooks'
import { errorToastStyle, successToastStyle } from '../../../utils/toastBgColors'

export type DeleteOrgProps = {
    showDeleteModal: boolean,
    setShowDeleteModal: React.Dispatch<React.SetStateAction<boolean>>,
    deleteTarget: Organisation | null,
    setDeleteTarget:React.Dispatch<React.SetStateAction<Organisation | null>>
}

const DeleteOrg = (props: DeleteOrgProps) => {

    const { setShowDeleteModal, showDeleteModal, deleteTarget,setDeleteTarget } = props

    const dispatch = useAppDispatch()

    const handleDeleteOrg = async () => {
        if (deleteTarget) {
            const deleted = await dispatch(deleteOrganisation({ orgId: deleteTarget._id })
            )
            if (deleteOrganisation.fulfilled.match(deleted)) {
                toast.success(deleted.payload.message, successToastStyle);

            }
            if (deleteOrganisation.rejected.match(deleted)) {
                toast.error(deleted.payload, errorToastStyle);
            }
            setShowDeleteModal(false);
            setDeleteTarget(null);
        }
    };
    return (
        <Dialog open={showDeleteModal} onOpenChange={setShowDeleteModal}>
            <DialogContent className="bg-[#1a1a2e] border-white/10 text-white">
                <DialogHeader>
                    <DialogTitle>Delete Organization</DialogTitle>
                    <DialogDescription className="text-gray-400">
                        Are you sure you want to delete "{deleteTarget?.name}"? This action cannot be undone.
                    </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                    <Button
                        variant="outline"
                        onClick={() => setShowDeleteModal(false)}
                        className="border-white/10 text-gray-400 hover:bg-white/10 hover:text-white h-12 px-6 rounded-xl"
                    >
                        Cancel
                    </Button>
                    <Button
                        onClick={handleDeleteOrg}
                        className="bg-red-500 hover:bg-red-600 h-12 px-6 rounded-xl"
                    >
                        Delete
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

export default DeleteOrg