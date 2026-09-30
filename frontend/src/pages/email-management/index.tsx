import { useEffect, useState } from 'react'
import { CheckIcon, Filter, MailCheck, Send, ChevronDown } from 'lucide-react'
import DateRangePicker, { DateRange, presets } from '../../components/ui/DateRangePicker'
import { useAppDispatch, useAppSelector } from '../../hooks/redux-hooks'
import { getEmailLogs, getEmailStats } from '../../features/super-admin/email/emailApi'
import { toast } from '../../components/ui/sonner'
import { EmailEvents, EmailLogType, EVENT_STYLES } from '../../features/super-admin/email/emailTypes'
import EmailContent from './modals/EmailContent'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../../components/ui/dropdown-menu'
import { cn } from '../../components/ui/utils'
import { Skeleton } from '../../components/ui/skeleton'
import { EmailStatCard } from './components/EmailStatCard'
import { Pagination } from '../../components/ui/pagination'
import { useIsMobile } from '../../components/ui/use-mobile'


const EmailStatSkeleton = () => (
    <div className="p-2 rounded-lg bg-black/30 backdrop-blur-md border border-white/10 min-h-[70px]">
        <div className="flex justify-between items-start mb-1">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-3 w-12" />
        </div>

        <Skeleton className="mt-2 h-2 w-full" />
    </div>
);



const STATUS = [
    { value: "Sent", event: "requests" }, { value: "Deliverd", event: "delivered" }, { value: "Opened", event: "opened" }, { value: "Soft bounce", event: "softBounces" }, { value: "Hard bounce", event: "hardBounces" }, { value: "Blocked", event: "blocked" }, { value: "Invalid", event: "invalid" }, { value: "Deferred", event: "deferred" }, { value: "Error", event: "error" }, {
        value: "Spam", event: "spam"
    },
]
const emailStatCards = [
    {
        title: "Delivered",
        value: (s: any) => s.delivered,
        total: (s: any) => s.requests,
    },
    {
        title: "Estimated openers",
        value: (s: any) => s.opens - s.uniqueOpens,
        total: (s: any) => (s.opens === 0 ? 100 : s.opens),
        info: true,
    },
    {
        title: "Trackable openers",
        value: (s: any) => s.uniqueOpens,
        total: (s: any) => (s.opens === 0 ? 100 : s.opens),
    },
    {
        title: "Unique clickers",
        value: (s: any) => s.uniqueClicks,
        total: (s: any) => s.requests,
    },
    {
        title: "Bounced",
        value: (s: any) => s.hardBounces + s.softBounces,
        total: (s: any) => s.requests,
    },
    {
        title: "Complaint",
        value: (s: any) => s.spamReports,
        total: (s: any) => s.requests,
    },
    {
        title: "Hard Bounced",
        value: (s: any) => s.hardBounces,
        total: (s: any) => s.requests,
    },
    {
        title: "Soft Bounced",
        value: (s: any) => s.softBounces,
        total: (s: any) => s.requests,
    },
    {
        title: "Blocked",
        value: (s: any) => s.blocked,
        total: (s: any) => s.requests,
    },
]

const TABLE_HEADERS = ["Events", "Date & Time", "Subject", "From", "To"]


const MailPage = () => {
    const [range, setRange] = useState<DateRange>(presets[3].get());
    const [open, setOpen] = useState<boolean>(false);
    const { stats: emailStats, logs } = useAppSelector(state => state.email.data)
    const { loading, nextOffset: _, hasMore, logLoading } = useAppSelector(state => state.email)
    const [limit, setLimit] = useState(20)
    const [status, setStatus] = useState<EmailEvents>("All")
    const [page, setPage] = useState(1);
    const [selectedEmail, setSelectedEmail] = useState<EmailLogType>()
    const [showEmailModal, setShowEmailModal] = useState(false)
    const [expandedLogId, setExpandedLogId] = useState<string | null>(null)
    
    const isMobile = useIsMobile()

    const dispatch = useAppDispatch()

    useEffect(() => {
        getEmailStatsDetails()
        getEmailLogsDetails()
        setPage(1)
    }, [range])
    useEffect(() => {
        getEmailLogsDetails()
        console.log(status)
    }, [limit, page, status])

    useEffect(() => {
        setPage(1)
    }, [status])

    const getEmailLogsDetails = async () => {
        const res = await dispatch(getEmailLogs({ limit, offset: (page - 1) * limit, startDate: range[0].toLocaleDateString("en-CA"), endDate: range[1].toLocaleDateString("en-CA"), event: status === "All" ? undefined : status }))

        if (getEmailLogs.rejected.match(res)) {
            toast.error(res.payload)
        }
    }

    const getEmailStatsDetails = async () => {
        const res = await dispatch(getEmailStats({ startDate: range[0].toLocaleDateString("en-CA"), endDate: range[1].toLocaleDateString("en-CA") }))

        if (getEmailStats.rejected.match(res)) {
            toast.error(res.payload)
        }

    }

    const totalPages = hasMore ? page + 1 : page;

    return (
        <div className="min-h-screen w-full overflow-x-hidden">
            <div className={`${isMobile ? 'px-4 py-4 w-full max-w-md mx-auto overflow-x-hidden box-border' : 'px-6 py-6'}`}>
                <div className={`${isMobile ? 'w-full min-w-0 overflow-hidden box-border' : ''} space-y-4 md:space-y-6`}>
                    {/* Header - Mobile/Desktop Responsive */}
            {isMobile ? (
                <div className="w-full max-w-full overflow-hidden">
                    <div className="flex items-start justify-between mb-4">
                        <div className="flex-1 min-w-0 pr-2 max-w-full overflow-hidden">
                            <h1 className="text-xl font-bold text-[var(--theme-text-primary)] mb-2 truncate">
                                Email Management
                            </h1>
                            <p className="text-[var(--theme-text-secondary)] text-sm truncate mb-3">Monitor email delivery and performance</p>
                            {loading ? (
                                <div className="flex items-center gap-3 mt-2">
                                    <div className="flex items-center gap-2">
                                        <Skeleton className="h-3 w-3 rounded-full" />
                                        <Skeleton className="h-3 w-16" />
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Skeleton className="h-3 w-3 rounded-full" />
                                        <Skeleton className="h-3 w-16" />
                                    </div>
                                </div>
                            ) : (
                                <div className="flex items-center gap-3 mt-2 text-sm text-[var(--theme-text-secondary)]">
                                    <div className="flex items-center gap-2">
                                        <Send className="h-3 w-3" />
                                        <span>{emailStats?.requests} req</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <MailCheck className="h-3 w-3" />
                                        <span>{emailStats?.delivered} sent</span>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            ) : (
                <div className="flex items-start justify-between">
                    <div>
                        <h1 className="text-3xl mb-2 font-bold text-[var(--theme-text-primary)]">
                            Email Management
                        </h1>
                        <p className="text-[var(--theme-text-secondary)]">Monitor email delivery, performance, and analytics</p>
                        {loading ? (
                            <div className="flex items-center gap-4 mt-2">
                                <div className="flex items-center gap-2">
                                    <Skeleton className="h-4 w-4 rounded-full" />
                                    <Skeleton className="h-4 w-32" />
                                </div>
                                <div className="flex items-center gap-2">
                                    <Skeleton className="h-4 w-4 rounded-full" />
                                    <Skeleton className="h-4 w-32" />
                                </div>
                            </div>
                        ) : (
                            <div className="flex items-center gap-4 mt-2 text-sm text-[var(--theme-text-secondary)]">
                                <div className="flex items-center gap-1">
                                    <Send className="h-4 w-4" />
                                    {emailStats?.requests} requested emails
                                </div>
                                <div className="flex items-center gap-1">
                                    <MailCheck className="h-4 w-4" />
                                    {emailStats?.delivered} emails sent
                                </div>
                            </div>
                        )}
                    </div>
                    <div className="flex items-center gap-3">
                        <DateRangePicker
                            value={range}
                            open={open}
                            onChange={setRange}
                            onOpenChange={setOpen}
                        />
                    </div>
                </div>
            )}

            {/* Mobile Date Picker */}
            {isMobile && (
                <div className="w-full">
                    <DateRangePicker
                        value={range}
                        open={open}
                        onChange={setRange}
                        onOpenChange={setOpen}
                    />
                </div>
            )}

            {/* Stats Cards */}
            <div className={`${isMobile ? 'w-full max-w-full overflow-x-auto -mx-4 px-4' : ''}`}>
                <div className={`grid ${isMobile ? 'grid-cols-2 gap-2 w-full' : 'grid-cols-3 lg:grid-cols-6 gap-4'}`}>
                {loading ? (
                    Array.from({ length: isMobile ? 4 : 6 }).map((_, i) => (
                        <EmailStatSkeleton key={i} />
                    ))
                ) : (
                    emailStatCards.map((card, index) => (
                        <EmailStatCard
                            key={index}
                            title={card.title}
                            value={card.value(emailStats)}
                            total={card.total(emailStats)}
                            info={card.info}
                        />
                    ))
                )}
            </div>
            </div>



            {/* Email Logs Section */}
            <div className={`relative group ${isMobile ? 'w-full max-w-md mx-auto overflow-hidden' : ''}`}>
                <div className={`absolute inset-0 bg-gradient-to-r from-orange-500/10 to-purple-500/10 rounded-3xl blur-xl ${isMobile ? 'hidden sm:block' : ''}`}></div>
                <div className={`relative bg-[#1a1a2e]/60 backdrop-blur-xl rounded-3xl ${isMobile ? 'p-4' : 'p-6'} border border-white/10 w-full max-w-full overflow-visible`}>
                    <div className={`flex ${isMobile ? 'flex-col gap-3' : 'items-center justify-between'} mb-4`}>
                        <h3 className={`text-[var(--theme-text-primary)] ${isMobile ? 'text-base' : 'text-lg'} font-semibold`}>Email Logs</h3>
                        <div className={`flex ${isMobile ? 'flex-col gap-2 w-full' : 'items-center gap-3'}`}>
                            <div className={`flex ${isMobile ? 'gap-2 w-full' : 'gap-3'} relative z-40`}>
                                <DropdownMenu>
                                    <DropdownMenuTrigger className={`${isMobile ? 'flex-1 h-9 text-xs px-2 min-w-0' : 'w-40 h-11'} bg-white/5 border border-white/10 text-[var(--theme-text-primary)] rounded-xl flex items-center gap-2 hover:bg-white/10 overflow-hidden`}>
                                        <Filter className="w-3 h-3 ml-2" />
                                        <span className="truncate">{status}</span>
                                        <ChevronDown className="ml-auto w-3 h-3 opacity-60" />
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent
                                        align="start"
                                        className="bg-[#1a1a2e] border border-white/10 text-white min-w-[150px] max-h-60 overflow-y-auto z-50"
                                    >
                                        <DropdownMenuItem 
                                            onClick={() => setStatus("All")}
                                            className={cn("cursor-pointer", status === "All" && "bg-white/10 text-orange-400")}
                                        >
                                            All
                                            {status === "All" && <CheckIcon className="ml-auto w-4 h-4" />}
                                        </DropdownMenuItem>
                                        {STATUS.map((s) => (
                                            <DropdownMenuItem
                                                key={s.value}
                                                onClick={() => setStatus(s.event as EmailEvents)}
                                                className={cn("cursor-pointer", status === s.event && "bg-white/10 text-orange-400")}
                                            >
                                                {s.value}
                                                {status === s.event && <CheckIcon className="ml-auto w-4 h-4" />}
                                            </DropdownMenuItem>
                                        ))}
                                    </DropdownMenuContent>
                                </DropdownMenu>

                                <DropdownMenu>
                                    <DropdownMenuTrigger
                                        className={`${isMobile ? 'flex-1 h-9 text-xs px-2 min-w-0' : 'w-32 h-11'} bg-white/5 border border-white/10 text-[var(--theme-text-primary)] rounded-xl flex items-center gap-2 hover:bg-white/10 overflow-hidden`}
                                    >
                                        <span className="truncate ml-2">Limit</span>
                                        <span className="font-medium">{limit}</span>
                                        <ChevronDown className="ml-auto w-3 h-3 opacity-60" />
                                    </DropdownMenuTrigger>

                                    <DropdownMenuContent
                                        align="start"
                                        className="bg-[#1a1a2e] border border-white/10 text-white min-w-[120px] max-h-60 overflow-y-auto z-50"
                                    >
                                        {[5, 10, 20, 50, 100].map((value) => (
                                            <DropdownMenuItem
                                                key={value}
                                                onClick={() => setLimit(value)}
                                                className={cn(
                                                    "flex justify-between cursor-pointer",
                                                    limit === value && "bg-white/10 text-orange-400"
                                                )}
                                            >
                                                {value}
                                                {limit === value && <CheckIcon className="w-4 h-4" />}
                                            </DropdownMenuItem>
                                        ))}
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </div>
                        </div>
                    </div>
                    <div className="overflow-x-hidden w-full max-w-full">
                        {isMobile ? (
                            // Mobile Card Layout
                            <div className="space-y-2 w-full max-w-full overflow-hidden">
                                {/* Loading */}
                                {logLoading &&
                                    Array.from({ length: (logs?.length ?? 0) + 5 }).map((_, i) => (
                                        <div key={i} className="bg-[#0a0a0f]/30 rounded-lg p-3 border border-white/10 w-full max-w-full overflow-hidden">
                                            <div className="flex justify-between items-center mb-2">
                                                <Skeleton className="h-4 w-12 rounded-full" />
                                                <Skeleton className="h-3 w-16" />
                                            </div>
                                            <Skeleton className="h-3 w-full mb-1" />
                                            <Skeleton className="h-3 w-2/3" />
                                        </div>
                                    ))}

                                {/* No data */}
                                {!loading && (!logs || logs.length === 0) && (
                                    <div className="text-center py-8">
                                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-orange-500/20 to-purple-500/20 flex items-center justify-center mx-auto mb-3">
                                            <MailCheck className="w-6 h-6 text-orange-400" />
                                        </div>
                                        <h3 className="text-sm font-semibold text-white mb-1">No Email Logs Found</h3>
                                        <p className="text-xs text-gray-400">No email logs match your current filters</p>
                                    </div>
                                )}

                                {/* Data - Email Cards */}
                                {!loading && logs?.length > 0 &&
                                    logs?.map((log, index) => {
                                        const logId = `${log.messageId}-${index}`;
                                        const isExpanded = expandedLogId === logId;
                                        
                                        return (
                                            <div
                                                key={index}
                                                className="bg-[#0a0a0f]/30 rounded-lg hover:bg-[#0a0a0f]/50 transition-colors w-full max-w-full overflow-hidden"
                                            >
                                                {/* Card Header - Always Visible */}
                                                <div 
                                                    className="flex justify-between items-center p-3 cursor-pointer w-full max-w-full overflow-hidden"
                                                    onClick={() => setExpandedLogId(isExpanded ? null : logId)}
                                                >
                                                    <div className="flex items-center gap-2 flex-1 min-w-0 overflow-hidden max-w-full">
                                                        <span
                                                            className={`px-2 py-0.5 text-xs rounded-full font-medium shrink-0 ${EVENT_STYLES[log.event as EmailEvents] ?? "bg-gray-500/15 text-gray-400"}`}
                                                        >
                                                            {log.event}
                                                        </span>
                                                        <div className="flex-1 min-w-0 overflow-hidden max-w-full">
                                                            <h3 className="text-[var(--theme-text-primary)] font-medium truncate text-xs">
                                                                {log.subject || "No subject"}
                                                            </h3>
                                                            <p className="text-[var(--theme-text-secondary)] text-xs truncate">
                                                                {log.email}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-1 shrink-0">
                                                        <span className="text-xs text-[var(--theme-text-secondary)]">
                                                            {new Date(log.date).toLocaleDateString()}
                                                        </span>
                                                        <svg 
                                                            className={`w-4 h-4 transition-transform text-gray-400 hover:text-orange-400 ${isExpanded ? 'rotate-180' : ''}`} 
                                                            fill="none" 
                                                            stroke="currentColor" 
                                                            viewBox="0 0 24 24"
                                                        >
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                                        </svg>
                                                    </div>
                                                </div>

                                                {/* Expanded Details */}
                                                {isExpanded && (
                                                    <div className="px-3 pb-3 space-y-2 border-t border-white/10 pt-2 w-full max-w-full overflow-hidden">
                                                        <div className="grid grid-cols-1 gap-1 text-xs w-full max-w-full">
                                                            <div className="flex justify-between items-start">
                                                                <span className="text-gray-400 shrink-0">From:</span>
                                                                <span className="text-[var(--theme-text-primary)] truncate ml-2 min-w-0 max-w-full">{log.from}</span>
                                                            </div>
                                                            <div className="flex justify-between items-start">
                                                                <span className="text-gray-400 shrink-0">To:</span>
                                                                <span className="text-[var(--theme-text-primary)] truncate ml-2 min-w-0 max-w-full">{log.email}</span>
                                                            </div>
                                                            <div className="flex justify-between items-start">
                                                                <span className="text-gray-400 shrink-0">Time:</span>
                                                                <span className="text-[var(--theme-text-primary)] text-right ml-2 min-w-0 break-all max-w-full">{new Date(log.date).toLocaleString()}</span>
                                                            </div>
                                                            {log.reason && (
                                                                <div className="flex justify-between items-start">
                                                                    <span className="text-gray-400 shrink-0">Reason:</span>
                                                                    <span className="text-red-400 truncate ml-2 min-w-0 max-w-full">{log.reason}</span>
                                                                </div>
                                                            )}
                                                        </div>
                                                        <button
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                setSelectedEmail(log);
                                                                setShowEmailModal(true);
                                                            }}
                                                            className="w-full mt-2 bg-gradient-to-r from-orange-500/20 to-purple-500/20 text-orange-400 px-3 py-1.5 rounded-lg border border-orange-500/30 hover:from-orange-500/30 hover:to-purple-500/30 transition-all text-xs font-medium max-w-full"
                                                        >
                                                            View Full Details
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })
                                }
                            </div>
                        ) : (
                            // Desktop Table Layout with Enhanced Horizontal Scroll
                            <div className="overflow-x-auto -mx-4 px-4 w-full">
                                <div className="min-w-[600px] w-full">
                                    <table className="w-full">
                                <thead>
                                    <tr className="border-b border-white/5">
                                        {TABLE_HEADERS.map(header => (
                                            <th className="text-left py-3 px-4 text-sm text-[var(--theme-text-secondary)]" key={header}>{header}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-white/10">
                                    {/* Loading */}
                                    {logLoading &&
                                        Array.from({ length: (logs?.length ?? 0) + 50 }).map((_, i) => (
                                            <tr key={i}>
                                                {Array.from({ length: 5 }).map((_, index) =>
                                                (
                                                    <td className="px-3 py-3" key={index}>
                                                        <Skeleton className="h-4 w-32" />
                                                    </td>
                                                )
                                                )}

                                            </tr>
                                        ))}

                                    {/* No data */}
                                    {!loading && (!logs || logs.length === 0) && (
                                        <tr>
                                            <td colSpan={5} className="text-center py-8 text-sm text-white/50">
                                                No data found
                                            </td>
                                        </tr>
                                    )}

                                    {/* Data */}
                                    {!loading && logs?.length > 0 &&
                                        logs?.map((log, index) => (
                                            <tr
                                                onClick={() => {
                                                    setSelectedEmail(log)
                                                    setShowEmailModal(true)
                                                }}
                                                key={index}
                                                className="hover:bg-white/5 transition-colors cursor-pointer"
                                            >
                                                {/* Event */}
                                                <td className="px-3 py-3">
                                                    <span
                                                        className={`px-2 py-0.5 text-xs rounded-full font-medium ${EVENT_STYLES[log.event as EmailEvents] ?? "bg-gray-500/15 text-gray-400"}`}
                                                    >
                                                        {log.event}
                                                    </span>
                                                </td>

                                                {/* Date */}
                                                <td className="px-3 py-2 text-sm text-[var(--theme-text-secondary)] whitespace-nowrap">
                                                    {new Date(log.date).toLocaleString()}
                                                </td>

                                                {/* Subject */}
                                                <td className="px-3 py-2 text-sm text-white max-w-[240px] truncate">
                                                    {log.subject || "—"}
                                                </td>

                                                {/* From */}
                                                <td className="px-3 py-2 text-sm text-[var(--theme-text-secondary)] max-w-[200px] truncate">
                                                    {log.from}
                                                </td>

                                                {/* Email */}
                                                <td className="px-3 py-2 text-sm text-[var(--theme-text-secondary)] max-w-[200px] truncate">
                                                    {log.email}
                                                </td>
                                            </tr>
                                        ))
                                    }
                                </tbody>
                            </table>
                                </div>
                            </div>
                        )}
                        
                        {/* Pagination */}
                        <div className="mt-4 w-full">
                            <Pagination
                                currentPage={page}
                                totalPages={totalPages}
                                onPageChange={setPage}
                                itemsPerPage={limit}
                                onItemsPerPageChange={setLimit}
                                showItemsPerPage={false}
                                align={isMobile ? 'center' : 'center'}
                            />
                        </div>

                    </div>
                </div>
            </div>
            <EmailContent show={showEmailModal} setShow={setShowEmailModal} log={selectedEmail!} />
                </div>
            </div>
        </div>
    )
}

export default MailPage