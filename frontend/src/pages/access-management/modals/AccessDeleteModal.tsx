import { ReactNode } from 'react';
import { Button } from '../../../components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '../../../components/ui/dialog';
import { Loader } from 'lucide-react';
import { useIsMobile } from '../../../components/ui/use-mobile';

type AccessDeleteModalProps = {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => Promise<any>;
    title?: string;
    description?: ReactNode;
    confirmButtonText?: string;
    loading: boolean;
}

export const AccessDeleteModal = ({
    isOpen,
    onClose,
    onConfirm,
    title = "Remove Access",
    description,
    confirmButtonText = "Confirm",
    loading
}: AccessDeleteModalProps) => {
    const isMobile = useIsMobile();

    const handleConfirm = async () => {
        try {
            await onConfirm();
            onClose();
        } catch (error) {
            // Error handling is done in the onConfirm callback
        }
    }

    return (
        <>
            <Dialog open={isOpen} onOpenChange={(open: boolean) => !open && onClose()} >
                <DialogContent className="bg-[#1a1a2e] border-white/10 text-white">
                    <DialogHeader>
                        <DialogTitle>{title}</DialogTitle>
                        <DialogDescription className="text-gray-400 my-3">
                            {description}
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={onClose}
                            className="border-white/10 text-gray-400 hover:bg-white/10 hover:text-white h-12 px-6 rounded-xl cursor-pointer"
                            disabled={loading}
                        >
                            Cancel
                        </Button>
                        <Button
                            onClick={handleConfirm}
                            className="bg-red-500 hover:bg-red-600 h-12 w-2/10! px-6 rounded-xl cursor-pointer"
                            disabled={loading}
                        >
                            {loading ? (
                                <>
                                  <Loader className={`animate-spin ${isMobile ? 'w-3 h-3' : 'w-4 h-4'}`} />
                                </>
                              ) : (
                                <>{confirmButtonText}</>
                              )}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    )
}