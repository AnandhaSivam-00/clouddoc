import { Activity, FC } from 'react'
import { Search } from 'lucide-react'

type Props = {
    isTable: boolean;
    dataLength: number;
    tableRowLength?: number;
    loading: boolean;
    customText?: string;
}

const NoDataFound: FC<Props> = ({
    isTable,
    dataLength,
    tableRowLength = 6,
    loading,
    customText = "Oops... No Data Found!"
}) => {
    return (
        <Activity mode={`${dataLength === 0 && !loading ? 'visible' : 'hidden'}`}>
            {isTable ? (
                <tr><td colSpan={tableRowLength} className="text-center py-6">
                    <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-gray-500/20 to-gray-600/20 flex items-center justify-center mx-auto mb-4">
                        <Search className="w-5 h-5 text-gray-400" />
                    </div>
                    <span className='text-white/80 mt-1 text-sm!'>{customText}</span>
                </td></tr>
            ) : (
                <div className="flex flex-col items-center justify-center">
                    <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-gray-500/20 to-gray-600/20 flex items-center justify-center mx-auto mb-4">
                        <Search className="w-5 h-5 text-gray-400" />
                    </div>
                    <span className='text-white/80 mt-1 text-sm!'>{customText}</span>
                </div>
            )}
        </Activity>
    )
}

export default NoDataFound