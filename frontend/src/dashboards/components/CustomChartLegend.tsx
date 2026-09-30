import { FC } from 'react'

export const CustomChartLegend: FC<{ 
    payload?: readonly any[];
    layout?: 'horizontal' | 'vertical';
}> = ({ payload = [], layout = 'vertical' }) => {
    return (
        <ul className={`flex ${layout === 'horizontal' ? 'flex-row space-x-5' : 'flex-col space-y-2 space-x-0'} items-start justify-start`}>
            {payload.map((entry, index) => (
                <li
                    key={`legend-item-${index}`}
                    className="flex items-center text-sm md:text-xs! lg:text-sm! text-white/50"
                >
                    <span
                        className="w-3 h-3 md:w-1! lg:w-3! rounded-xs mr-2 shadow-sm"
                        style={{ backgroundColor: entry.color }}
                    />
                    {entry.value}
                </li>
            ))}
        </ul>
    )
}