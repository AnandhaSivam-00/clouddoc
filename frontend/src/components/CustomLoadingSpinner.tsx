import { Activity, FC } from 'react'
import { Skeleton } from './ui/skeleton';

type Props = {
    isTable: boolean;
    tableRowLength?: number;
    loading: boolean;
    count?: number;
    skHeight?: string;
    gridStyle?: string;
}

const CustomLoadingSpinner: FC<Props> = ({ 
    isTable,
    tableRowLength = 6, 
    loading, 
    count = 3, 
    skHeight = 'h-10',
    gridStyle
}) => {
    return (
        <Activity mode={`${loading ? 'visible' : 'hidden'}`}>
            {isTable ? (
                <>
                    {[...Array(count)].map((_, i) => (
                        <tr key={i} className={`${i == 0 ? 'pt-7!' : 'pt-7!'}`}>
                            {[...Array(tableRowLength)].map((_, j) => (
                                <td key={j} className={`${i === 0 ? 'pt-7!' : ''} p-1.5`}>
                                    <Skeleton className={`w-full ${skHeight}`} />
                                </td>
                            ))}
                        </tr>
                    ))}
                </>
            ) : (
                <div className={gridStyle ? `${gridStyle}` : 'flex flex-col justify-center items-center my-1'}>
                    {[...Array(count)].map((_, i) => (
                        <Skeleton key={i} className={`w-full ${skHeight}`} />
                    ))}
                </div>
            )}
        </Activity>
    )
}

export default CustomLoadingSpinner