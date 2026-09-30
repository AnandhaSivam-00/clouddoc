import { FC } from 'react'

const TilesLayout: FC<{
  className?: string;
  title: string;
  children: React.ReactNode;
  rightContent?: React.ReactNode;
}> = ({ className, title, children, rightContent }) => {
  return (
    <div className={`relative overflow-hidden bg-[#1a1a2e] rounded-xl p-4 border border-white/5 backdrop-blur-sm flex flex-col w-full h-auto ${className}`}>
        <div className="flex flex-row justify-between items-center mb-5">
            <h3 className="text-[0.95rem] font-semibold text-white/50 uppercase tracking-wider">{title}</h3>
            {rightContent}
        </div>
        {children}
    </div>
  )
}

export default TilesLayout