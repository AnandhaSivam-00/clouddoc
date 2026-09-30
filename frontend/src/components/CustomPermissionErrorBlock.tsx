import React from 'react'
import { BrickWallFire, HatGlasses, ShieldAlert, ShieldX, Shredder } from 'lucide-react'

import { ErrorTypes } from '../utils/enums/error.enum'

interface Props {
  error: any
  className?: string
}

const CustomLayout = [
    { id: ErrorTypes.AUTHORIZATION_ERROR, icon: BrickWallFire, label: 'Authorization Error' },
    { id: ErrorTypes.AUTHENTICATION_ERROR, icon: HatGlasses, label: 'Authentication Error' },
    { id: ErrorTypes.VALIDATION_ERROR, icon: ShieldAlert, label: 'Validation Error' },
    { id: ErrorTypes.BAD_REQUEST, icon: ShieldAlert, label: 'Bad Request' },
    { id: ErrorTypes.NOT_FOUND, icon: Shredder, label: 'Resource Not Found' },
    { id: ErrorTypes.CONFLICT_ERROR, icon: BrickWallFire, label: 'Conflict Error' },
    { id: ErrorTypes.RATE_LIMIT_ERROR, icon: BrickWallFire, label: 'Rate Limit Error' },
    { id: ErrorTypes.INTERNAL_SERVER_ERROR, icon: ShieldX, label: 'Internal Server Error' },
]

const CustomPermissionErrorBlock: React.FC<Props> = ({ error, className }) => {
    const SelectedIcon = CustomLayout.find((layout) => layout.id === error.title)?.icon || BrickWallFire;

    return (
        <div className={`w-auto h-auto flex flex-col justify-center items-center gap-3 p-2 ${className}`}>
            <div className='bg-gradient-to-br from-blue-500/20 to-purple-500/20 rounded-lg p-3 w-[10vw] h-[14vh]'>
                <SelectedIcon className='w-full h-full text-slate-400' strokeWidth={1.5}/>
            </div>

            <h3 className='text-muted-foreground line-clamp-1 break-all text-xl font-semibold'>{CustomLayout.find((layout) => layout.id === error.title)?.label || 'Unknown Error'}</h3>

            <h6 className='text-muted-foreground line-clamp-1 break-all text-wrap'>{error.message}</h6>
        </div>
    )
}

export default CustomPermissionErrorBlock