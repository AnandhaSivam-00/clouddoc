import React, { SetStateAction, useEffect, useState } from 'react'
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '../../../components/ui/drawer'
import { EmailEvents, EmailLogType, EVENT_STYLES } from '../../../features/super-admin/email/emailTypes'
import { useAppDispatch, useAppSelector } from '../../../hooks/redux-hooks'
import { getEmailContent } from '../../../features/super-admin/email/emailApi'
import { toast } from '../../../components/ui/sonner'
import { errorToastStyle } from '../../../utils/toastBgColors'
import EmailPreview from '../components/EmailPreview'
import { clearEmailContent } from '../../../features/super-admin/email/emailSlice'
import { ArrowDown, ArrowDownNarrowWide, ChevronDown, LucideArrowDownRightSquare } from 'lucide-react'

type EmailContentProps = {
    show: boolean,
    setShow: React.Dispatch<React.SetStateAction<boolean>>,
    log: EmailLogType
}

const EmailContent = ({ show, setShow, log }: EmailContentProps) => {
    const emailHeaderContent = [
        { key: "Send on", value: log?.date },
        { key: "From", value: log?.from },
        { key: "To", value: log?.email },
        { key: "Subject", value: log?.subject },
        { key: "Message ID", value: log?.messageId },

    ]
    const { content } = useAppSelector(state => state.email.data)
    const { emailContentLoading } = useAppSelector(state => state.email)

    useEffect(() => {
        if (log?.messageId) {
            getEmailContentDetails()

        }
    }, [log])

    const dispatch = useAppDispatch()
    const [hide, setHide] = useState(false)
    const getEmailContentDetails = async () => {
        const res = await dispatch(getEmailContent({ messageId: log?.messageId }))
        console.log(content.events)

        if (getEmailContent.rejected.match(res)) {
            toast.error(res.payload, {
                style: errorToastStyle
            })
        }
    }
    return (
        <div>
            <Drawer open={show} onOpenChange={(value: boolean) => {
                setShow(value)
                clearEmailContent()

            }} direction="right">
                <DrawerContent className="bg-gradient-to-br from-[#0f0f1e] via-[#121226] to-[#1a1a35] border-white/10 text-white ">
                    <div className="h-full overflow-y-auto p-2">

                        {/* HEADER */}
                        <DrawerHeader className="px-0 pb-6 border-b border-white/10">
                            <DrawerTitle className="text-2xl font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
                                Email Detail
                            </DrawerTitle>
                            <DrawerDescription className="text-gray-400 mt-2 text-base">
                                Detailed information about the selected Email
                            </DrawerDescription>
                        </DrawerHeader>
                        <div className='p-1 text-white'>
                            {emailHeaderContent?.map((email, index) => (
                                <div className='flex flex-col sm:flex-row gap-2 w-full p-2 bg-black/30 backdrop-blur-md rounded-xl mt-1' key={index}>
                                    <div className='p-2 sm:w-30 flex sm:justify-end font-medium'>
                                        {email.key} :
                                    </div>
                                    <div className='p-2 flex-1 break-words'>
                                        {email.key === "Send on" ? new Date(email.value!).toLocaleString("en-IN", {
                                            day: "2-digit",
                                            month: "short",
                                            year: "numeric",
                                            hour: "2-digit",
                                            minute: "2-digit",
                                            second: "2-digit",
                                            timeZoneName: "long",
                                        })
                                            : email.value}
                                    </div>

                                </div>
                            ))}

                            {log?.reason && (
                                <div className='flex flex-col sm:flex-row gap-2 w-full p-2 bg-black/30 backdrop-blur-md rounded-xl mt-1'>
                                    <div className='p-2 sm:w-30 flex sm:justify-end font-medium'>
                                        Reason :
                                    </div>
                                    <div className='p-2 flex-1 break-words'>
                                        {log?.reason}
                                    </div>

                                </div>
                            )}
                            <h5 className='text-xl font-bold mt-3'>Email Body</h5>
                            {
                                emailContentLoading ? (
                                    <div className='shimmer p-10 mb-3 mt-3'></div>
                                ) : (<div className='mt-3 '>
                                    <EmailPreview htmlBody={content?.body} />
                                </div>)
                            }

                            <div className='mt-3'>
                                <button className='text-lg font-bold flex gap-1 items-center cursor-pointer bg-white/10 p-2 rounded-lg w-full justify-between' onClick={() => setHide(!hide)}> History
                                    <ChevronDown className='h-5 mt-1' />
                                </button>
                                {!hide && content?.events?.map((event, index) => (
                                    <div key={index} className='flex flex-col sm:flex-row gap-2 sm:gap-5 p-2 pl-5 bg-black/30 backdrop-blur-md rounded-xl mt-1 mb-1'>
                                        <div className='sm:w-20'>
                                            <span
                                                className={`px-2 py-0.5 text-xs rounded-full font-medium
                                                ${EVENT_STYLES[event.name as EmailEvents] ?? "bg-gray-500/15 text-gray-400"}
                                              `}
                                            >
                                               {event.name}
                                            </span>
                                            </div>
                                        <div className='flex-1 text-sm sm:text-base'>{new Date(event.time).toLocaleString()}</div>
                                    </div>
                                ))}
                            </div>

                            {log?.reason && (
                                <div className='w-full p-2 flex justify-center  mt-3'>
                                    <button className='bg-orange-400 p-2 rounded-full pl-3 pr-3'>Resend</button>
                                </div>
                            )}

                        </div>

                    </div>
                </DrawerContent>

            </Drawer>
        </div>
    )
}

export default EmailContent