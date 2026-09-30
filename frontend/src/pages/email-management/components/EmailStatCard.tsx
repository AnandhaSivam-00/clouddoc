import { Info } from "lucide-react"
import { Progress } from "../../../components/ui/progress"
import { useIsMobile } from "../../../components/ui/use-mobile"

type EmailStatCardProps = {
    title: string
    value: number
    total: number
    info?: boolean
}
export const EmailStatCard = ({ title, value, total, info, }: EmailStatCardProps) => {
    const isMobile = useIsMobile()
    
    return (
        <div className={`relative group w-full max-w-full overflow-hidden ${isMobile ? 'min-h-[70px]' : 'min-h-[80px]'}`}>
            <div className="absolute inset-0 bg-gradient-to-r from-orange-500/10 to-purple-500/10 rounded-xl blur-sm"></div>
            <div className={`relative bg-[#1a1a2e]/60 backdrop-blur-xl rounded-xl ${isMobile ? 'p-3' : 'p-4'} border border-white/10 h-full w-full max-w-full overflow-hidden`}>
                <div className="flex justify-between items-start mb-2 w-full max-w-full overflow-hidden">
                    <header className={`flex gap-1 items-center ${isMobile ? 'text-xs' : 'text-sm'} font-medium leading-tight text-gray-300 flex-1 min-w-0 overflow-hidden`}>
                        <span className="truncate">{title}</span>
                        {info && <Info className="h-3 w-3 cursor-pointer shrink-0 text-blue-400" />}
                    </header>
                    <footer className={`${isMobile ? 'text-xs' : 'text-sm'} font-semibold text-right text-white shrink-0`}>
                        {value}/{total}
                    </footer>
                </div>

                <div className="mt-2 w-full max-w-full overflow-hidden">
                    <Progress value={value} range={total || 1} />
                </div>
            </div>
        </div>
    )
}
