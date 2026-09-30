import { Edit2 } from 'lucide-react';
import { Button } from '../../../components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '../../../components/ui/dialog';
import { MetadataAccessModalType } from '../types';
import { formatDate, formatTime } from '../../../utils/datetimeFormattor';
import { captializeFirstLetter, getInitials } from '../../../utils/textFormattor';
import { GlassFileIcon, GlassFolderIcon } from '../../../assets/Icons/Icons';

type ResourceMetadataModalProps = {
    showMetadataModal: MetadataAccessModalType,
    setShowMetadataModal: (value: MetadataAccessModalType) => void
}

export const ResourceMetadataModal = ({
    showMetadataModal,
    setShowMetadataModal
}: ResourceMetadataModalProps) => {

    const { isOpen, resource } = showMetadataModal;

    const handleOpenChange = (open: boolean) => {
        setShowMetadataModal({
            isOpen: open,
            resource: open ? resource : null
        });
    }

    return (
        <>
            <Dialog open={isOpen} onOpenChange={handleOpenChange} modal={true}>
                <DialogContent className="bg-[#1a1a2e] border-white/10 text-white">
                    <DialogHeader>
                        <DialogTitle className="text-2xl font-semibold text-white flex items-center gap-3">
                            {captializeFirstLetter(resource?.resourceType || '')} Details
                        </DialogTitle>
                        <DialogDescription className="text-gray-400 mt-2 text-left">
                            View comprehensive details about this resource.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="flex flex-col justify-center gap-y-8 py-5">
                        <div className="relative grid grid-cols-12 gap-x-5 mb-0!">
                            <div className='col-span-7 sm:col-span-9'>
                                <label
                                    className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2"
                                >
                                    Resource Name
                                </label>
                                <div
                                    className="flex items-center gap-3 p-3 bg-[#22222f] backdrop-blur-xl rounded-lg border border-white/10"
                                >
                                    {/* <div className="absolute inset-0 bg-gradient-to-r from-orange-500/10 to-purple-500/10 rounded-3xl blur-xl"></div> */}
                                    <span className="text-lg font-medium text-white/90">{resource?.resourceName?.split('.')[0]}</span>
                                </div>
                            </div>
                            <div className='col-span-5 sm:col-span-3 h-full'>
                                <label
                                    className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2"
                                >
                                    Resource Type
                                </label>
                                <div className="h-13 flex justify-center items-center bg-[#22222f] backdrop-blur-xl rounded-lg border border-white/10 p-1.5">
                                    {resource?.resourceType === 'folder' ? (
                                        <GlassFolderIcon height={30} width={30} uid={resource?.resourceId} />
                                    ) : (
                                        <GlassFileIcon height={30} width={30} uid={resource?.resourceId} />
                                    )}
                                </div>
                            </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-t border-gray-700 pt-4">
                            <div className="space-y-6 flex flex-row md:flex-col justify-between gap-x-8">
                                <div>
                                    <label
                                        className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Created
                                        By</label>
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-500 to-purple-500 flex items-center justify-center shadow-lg shadow-slate-600/40">
                                            <span className="text-white font-medium">
                                                {getInitials(resource?.createdBy?.name!)}
                                            </span>
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium text-white/90">{resource?.createdBy?.name}</p>
                                            <p className="text-xs text-slate-500">{resource?.createdBy?.email}</p>
                                        </div>
                                    </div>
                                </div>
                                <div>
                                    <label
                                        className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Created
                                        At</label>
                                    <p
                                        className="text-sm text-slate-400 font-mono bg-gray-800 inline-block px-2 py-1 rounded">
                                        {formatDate(resource?.createdAt!)} <span className="text-slate-400 mx-1">|</span> {formatTime(resource?.createdAt!)}
                                    </p>
                                </div>
                            </div>
                            <div className="space-y-6 flex flex-row md:flex-col justify-between gap-x-8">
                                <div>
                                    <label
                                        className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Last
                                        Updated By</label>
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-500 to-purple-500 flex items-center justify-center shadow-lg shadow-slate-600/40">
                                            <span className="text-white font-medium">
                                                {getInitials(resource?.updatedBy?.name!)}
                                            </span>
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium text-white/90">{resource?.updatedBy?.name}</p>
                                            <p className="text-xs text-slate-500">{resource?.updatedBy?.email}</p>
                                        </div>
                                    </div>
                                </div>
                                <div>
                                    <label
                                        className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Updated
                                        At</label>
                                    <p
                                        className="text-sm text-slate-400 font-mono bg-gray-800 inline-block px-2 py-1 rounded">
                                        {formatDate(resource?.updatedAt!)} <span className="text-slate-400 mx-1">|</span> {formatTime(resource?.updatedAt!)}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>


                    <DialogFooter className="gap-2">
                        <Button
                            // onClick={handleEditAccess}
                            className="h-12 px-6 rounded-xl shadow-lg text-white font-semibold"
                            style={{
                                backgroundColor: '#FF7619',
                                boxShadow: '0 10px 15px -3px rgba(255, 118, 25, 0.3)'
                            }}
                            disabled={true}
                        >
                            <Edit2 className="w-4 h-4 mr-2" />
                            Edit Access
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    )
}
