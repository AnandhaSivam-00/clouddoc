import { FileArchive, Loader, Mail, Plus, Search, SendHorizonal, XCircle } from 'lucide-react'
import React, { FC, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '../../../components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '../../../components/ui/dialog'
import { Input } from '../../../components/ui/input'
import { useIsMobile } from '../../../components/ui/use-mobile'
import { searchEmails } from '../../../features/file-manager/fileManagerApi'
import { FileItem } from '../../../features/file-manager/fileManagerType'
import { sharePolicyFileToUsers } from '../../../features/policy-file-sharing/policyApi'
import { useAppDispatch } from '../../../hooks/redux-hooks'
import { errorToastStyle, successToastStyle, warningToastStyle } from '../../../utils/toastBgColors'
import { DateTimePicker } from '../../../components/ui/date-time-picker'
import { formatForDatetimeLocal } from '../../../utils/datetimeFormattor'

type SharePolicyModalProps = {
    showPolicyShareModal: boolean,
    setShowPolicyShareModal: React.Dispatch<React.SetStateAction<boolean>>
    selectedFile: FileItem | null,
    loading: boolean,
    setSelectedFile: React.Dispatch<React.SetStateAction<FileItem | null>>,
    orgId: string
}

const SharePolicyModal: FC<SharePolicyModalProps> = (props) => {
    const { setShowPolicyShareModal, showPolicyShareModal, selectedFile, setSelectedFile, loading, orgId } = props
    const [email, setEmail] = useState("")
    const [emails, setEmails] = useState<string[]>([])
    const [debounce, setDebounce] = useState("")
    const [searchedEmailsFromDB, setSearchedEmailsFromDB] = useState<string[]>([])
    const [expirationDate, setExpirationDate] = React.useState<string | undefined>();
    const isMobile = useIsMobile();

    const dispatch = useAppDispatch()
    useEffect(() => {
        if (email) {
            searchEmailIds()
        }
    }, [debounce])

    useEffect(() => {
        const handler = setTimeout(() => {
            setDebounce(email)
        }, 2000)

        return () => clearTimeout(handler)
    }, [email])

    const searchEmailIds = async () => {
        const res = await dispatch(searchEmails({ email }))

        if (searchEmails.fulfilled.match(res)) {
            console.log(res.payload.data)
            setSearchedEmailsFromDB(res.payload.data)
        }
        if (searchEmails.rejected.match(res)) {
            toast.error(res.payload, errorToastStyle)
        }
    }

    const validateEmail = (email: string): string | undefined => {
    if (!email) return 'Email is required';
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) return 'Please enter a valid email address';
    return undefined;
    };

    const handleShare = async () => {

        const res = await dispatch(sharePolicyFileToUsers({fileId:selectedFile?._id!,reqPayload:{emails,fileName:selectedFile?.name!, fileType:selectedFile?.fileType!,expiresAt:expirationDate,orgId}}))

        if(sharePolicyFileToUsers.fulfilled.match(res)){
            toast.success(res.payload.message,successToastStyle)
            setShowPolicyShareModal(false)
            setEmail('')
            setEmails([])
            setSearchedEmailsFromDB([])
            setSelectedFile(null)
        }
        if(sharePolicyFileToUsers.rejected.match(res)){
            toast.error(res.payload,errorToastStyle)
        }

    }
    const addEmail = (value?: string) => {
        const finalEmail = value ?? email;

        if (!finalEmail) return;

        // if (!validateEmail(finalEmail)) {
        //     return toast.warning("Please add valid Email", warningToastStyle);
        // }

        if (emails.includes(finalEmail)) {
            return toast.warning("Duplicate Email", warningToastStyle);
        }

        setEmails(prev => [...prev, finalEmail]);
        setEmail('');
        setSearchedEmailsFromDB(prev => prev.filter((em: any) => em.email != finalEmail))
    };

    const removeEmail = (email: string) => {
        const updatedEmails = emails.filter(em => em !== email)
        setEmails(updatedEmails)
    }
    return (
        <Dialog open={showPolicyShareModal} onOpenChange={(val: any) => {
            setShowPolicyShareModal(val)
            setEmail('')
            setEmails([])
            setSearchedEmailsFromDB([])
            setSelectedFile(null)
        }
        }>
            <DialogContent className={`bg-[#1a1a2e] border-white/10 text-white ${isMobile ? 'w-[calc(100vw-2rem)] max-w-sm p-4' : 'max-w-md p-6'} overflow-y-auto max-h-[90vh]`}>
                <DialogHeader className={`${isMobile ? 'gap-2' : 'gap-3'}`}>
                    <DialogTitle className={`font-bold text-white flex items-center gap-3 ${isMobile ? 'text-lg' : 'text-2xl'}`}>
                        <div
                            className={`rounded-xl flex items-center justify-center shadow-lg ${isMobile ? 'w-8 h-8' : 'w-10 h-10'}`}
                            style={{
                                backgroundColor: '#FF7619',
                                boxShadow: '0 10px 15px -3px rgba(255, 118, 25, 0.3)',
                            }}
                        >
                            <FileArchive className={`text-white ${isMobile ? 'w-4 h-4' : 'w-5 h-5'}`} />
                        </div>
                        Share Policy File
                    </DialogTitle>
                </DialogHeader>

                <div className={`space-y-3 overflow-y-auto max-h-[calc(90vh-200px)] ${isMobile ? 'px-0' : ''}`}>
                    <div>
                        <div className={`text-gray-300 mb-2 font-medium flex gap-1 items-center border p-2 rounded-2xl py-3 pl-5 ${isMobile ? 'text-xs' : 'text-sm'}`}>
                            <FileArchive className={isMobile ? 'w-3 h-3' : 'w-4 h-4'} />{selectedFile?.name}
                        </div>

                    </div>
                    <div className='flex gap-1 items-center relative '>
                        <Search className={`absolute left-2 w-4 ${isMobile ? 'h-3' : 'h-5'}`} />
                        <Input
                            value={email}
                            type='search'
                            onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                    e.preventDefault();
                                    addEmail();
                                }
                            }}
                            className={`px-10 ${isMobile ? 'py-2 text-xs h-8' : 'py-6 text-sm'}`} placeholder='Search by Email' onChange={(e) => setEmail(e.target.value)} />
                        <Plus className={`absolute right-2 w-4 cursor-pointer ${isMobile ? 'h-3' : 'h-5'}`} onClick={() => addEmail()} />
                    </div>
                </div>
                {searchedEmailsFromDB?.length > 0 && (
                    <div className={`p-3 flex flex-col gap-1 max-h-40 overflow-scroll overflow-x-hidden ${isMobile ? 'text-xs' : 'text-sm'}`} style={{ scrollbarColor: "white", scrollbarWidth: "thin" }}>
                        {searchedEmailsFromDB?.map((email: any) => {
                            return (
                                <button className="border text-left p-2 cursor-pointer rounded-lg hover:bg-white/5" key={email.email} onClick={() => {
                                    addEmail(email.email)
                                }}>
                                    <div className='flex gap-1 items-center'>
                                        <Mail className={isMobile ? 'w-3 h-3' : 'w-4 h-4'} />{email.email}
                                    </div>
                                </button>
                            )
                        })}
                    </div>
                )}
                <div className={`max-h-40 overflow-scroll overflow-x-hidden ${isMobile ? 'text-xs' : 'text-sm'}`} style={{ scrollbarColor: "white", scrollbarWidth: "thin" }}>
                    {emails.map((email) => {
                        return (
                            <div key={email} className='p-2 border m-1 rounded-lg relative'>
                                <div className='flex gap-2 items-center'>
                                    <Mail className={isMobile ? 'w-3 h-3' : 'w-4 h-4'} />{email}
                                </div>
                                <XCircle className={`absolute right-1 top-2 cursor-pointer text-red-400 ${isMobile ? 'w-3 h-3' : 'w-4 h-4'}`} onClick={() => removeEmail(email)} />
                            </div>
                        )
                    })}
                </div>

                <DialogFooter className={`gap-2 flex-col-reverse justify-center items-center sm:flex-row ${isMobile ? 'mt-4' : 'mt-6'}`}>
                    <div className={`w-full ${isMobile ? 'text-xs' : 'text-sm'}`}>
                        <label className="text-gray-300 mb-1 block font-medium">Expiration Date</label>
                        
                        <DateTimePicker 
                            value={expirationDate ? new Date(expirationDate) : undefined}
                            onChange={(date) => setExpirationDate(date ? formatForDatetimeLocal(date) : undefined)}
                            className={`w-auto bg-white/5 border border-white/10 text-white rounded-lg p-2 cursor-pointer ${isMobile ? 'text-xs' : 'text-sm'}`}
                        />
                    </div>
                    <Button
                        onClick={handleShare}
                        disabled={emails.length == 0 || !expirationDate}
                        className={`rounded-xl shadow-lg text-white font-semibold cursor-pointer ${isMobile ? 'h-9 px-4 text-xs' : 'h-12 px-6'}`}
                        style={{
                            backgroundColor: '#FF7619',
                            boxShadow: '0 10px 15px -3px rgba(255, 118, 25, 0.3)',
                        }}
                    >
                        {loading ? (
                            <>
                                <Loader className={`mr-2 animate-spin ${isMobile ? 'w-3 h-3' : 'w-4 h-4'}`} />
                                Sending...
                            </>
                        ) : (
                            <>
                                <SendHorizonal className={isMobile ? 'w-3 h-3' : 'w-4 h-4'} />
                                Send
                            </>
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

export default SharePolicyModal