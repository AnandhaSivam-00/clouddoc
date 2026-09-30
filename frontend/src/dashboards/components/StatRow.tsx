import { FC } from 'react'
import { captializeFirstLetter } from '../../utils/textFormattor';
import { CHART_COLOR } from '../../utils/constant';

const barColor = [CHART_COLOR.yellowDim, CHART_COLOR.cyanDim, CHART_COLOR.purpleDim, CHART_COLOR.greenDim, CHART_COLOR.orangeDim, CHART_COLOR.blue]

export const StatRow: FC<{
    index: number;
    label: string,
    value: number,
    bar?: boolean,
    total?: number,
}> = ({ index, label, value, bar, total }) => {
      const pct = total ? (value / total) * 100 : 0;

      return (
        <div className='flex items-center gap-4 mb-5 w-full'>
          <p className='text-sm md:text-md! text-white shrink-0 w-20 md:w-30!'>{captializeFirstLetter(label)}</p>
          {bar && (
            <div className='flex-1 h-1.5 rounded-xl bg-white/15 overflow-hidden'>
              <div 
                className='h-full rounded-xl transition-all duration-500 ease-in-out'
                style={{ 
                  width: `${pct}%`,
                  backgroundColor: barColor[index % barColor.length]
                }} 
              />
            </div>
          )}
          <p className={`text-md text-white font-medium ${bar ? 'ml-0' : 'ml-auto'}`}>{value.toLocaleString()}</p>
        </div>
      );
}