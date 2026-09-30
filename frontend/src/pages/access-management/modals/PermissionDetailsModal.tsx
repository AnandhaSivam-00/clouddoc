import { Clock, Info } from 'lucide-react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '../../../components/ui/dialog';
import { PermissionDetailsModalType } from '../types';
import { formatDate, formatTime, getTimeRemaining } from '../../../utils/datetimeFormattor';
import { getInitials } from '../../../utils/textFormattor';
import { useIsMobile } from '../../../components/ui/use-mobile';
import LiveTime from '../../../components/LiveTime';

type PermissionDetailsModalProps = {
    showDetailsModal: PermissionDetailsModalType,
    setShowDetailsModal: (value: PermissionDetailsModalType) => void
}

export const PermissionDetailsModal = ({
    showDetailsModal,
    setShowDetailsModal
}: PermissionDetailsModalProps) => {

    const { isOpen, permission } = showDetailsModal;
    const isMobile = useIsMobile();

    const handleOpenChange = (open: boolean) => {
        setShowDetailsModal({
            isOpen: open,
            permission: open ? permission : null
        });
    }

    const timeRemaining = permission?.expireAt ? <LiveTime date={permission.expireAt} formatter={getTimeRemaining} /> : null;

    return (
        <Dialog open={isOpen} onOpenChange={handleOpenChange} modal={true}>
            <DialogContent className={`bg-[#1a1a2e] border-white/10 text-white ${isMobile ? 'p-4' : 'p-6'}`}>
                <DialogHeader>
                    <DialogTitle className="text-2xl font-semibold text-white flex items-center gap-3">
                        Permission Details
                    </DialogTitle>
                    <DialogDescription className="text-gray-400 mt-2 text-left">
                        View comprehensive details about this permission grant.
                    </DialogDescription>
                </DialogHeader>

                <div className="flex flex-col gap-y-8 py-5">
                    <div className={`grid grid-cols-1 md:grid-cols-2 gap-6`}>
                        <div className="space-y-6 flex flex-row md:flex-col justify-between gap-x-8">
                            <div>
                                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
                                    Granted By
                                </label>
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-500 to-purple-500 flex items-center justify-center shadow-lg shadow-slate-600/40">
                                        <span className="text-white font-medium">
                                            {getInitials(permission?.grantedBy?.name || '')}
                                        </span>
                                    </div>
                                    <div>
                                        <p className="text-sm font-medium text-white/90">{permission?.grantedBy?.name}</p>
                                        <p className="text-xs text-slate-500">{permission?.grantedBy?.email}</p>
                                        {(permission?.grantedBy as any)?.role && (
                                            <p className="text-[10px] text-orange-400 uppercase mt-0.5">{(permission?.grantedBy as any).role}</p>
                                        )}
                                    </div>
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
                                    Granted At
                                </label>
                                <p className="text-sm text-slate-400 font-mono bg-gray-800 inline-block px-2 py-1 rounded">
                                    {permission?.grantedAt ? (
                                        <>
                                            {formatDate(permission.grantedAt)} <span className="text-slate-400 mx-1">|</span> {formatTime(permission.grantedAt)}
                                        </>
                                    ) : 'N/A'}
                                </p>
                            </div>
                        </div>

                        <div className="space-y-6 flex flex-row md:flex-col justify-between gap-x-8">
                            <div>
                                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
                                    Last Updated By
                                </label>
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-500 to-purple-500 flex items-center justify-center shadow-lg shadow-slate-600/40">
                                        <span className="text-white font-medium">
                                            {getInitials(permission?.updatedBy?.name || '')}
                                        </span>
                                    </div>
                                    <div>
                                        <p className="text-sm font-medium text-white/90">{permission?.updatedBy?.name}</p>
                                        <p className="text-xs text-slate-500">{permission?.updatedBy?.email}</p>
                                        {(permission?.updatedBy as any)?.role && (
                                            <p className="text-[10px] text-orange-400 uppercase mt-0.5">{(permission?.updatedBy as any).role}</p>
                                        )}
                                    </div>
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
                                    Updated At
                                </label>
                                <p className="text-sm text-slate-400 font-mono bg-gray-800 inline-block px-2 py-1 rounded">
                                    {permission?.updatedAt ? (
                                        <>
                                            {formatDate(permission.updatedAt)} <span className="text-slate-400 mx-1">|</span> {formatTime(permission.updatedAt)}
                                        </>
                                    ) : 'N/A'}
                                </p>
                            </div>
                        </div>
                    </div>

                    {permission?.expireAt && (
                        <div className="border-t border-white/10 pt-6">
                            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">
                                Validity Status
                            </label>
                            <div className="flex items-start gap-3 bg-emerald-500/10 border border-blue-500/20 animate-fade-in rounded-xl p-4">
                                <Info className="w-5 h-5 mt-0.5 shrink-0 text-blue-500" />
                                <div className="flex flex-col justify-center items-start gap-3 text-white/90 mb-2">
                                    <span className='text-md block'>Note</span>
                                    <div className='flex items-center gap-4'>
                                        <Clock className="w-5 h-5" />
                                        <span className="font-semibold">{timeRemaining}</span>
                                    </div>
                                    <p className='text-slate-400 text-xs'>It will be automatically erased after the time's up.</p>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
};
