import { FC, ReactNode } from 'react'
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip'
import { Button } from './ui/button'

type Props = {
    buttonStyle: string;
    tooltip: string;
    icon: ReactNode;
    disabled?: boolean;
    onClick: () => void;
}

const CustomButtonWithTooltip: FC<Props> = ({ buttonStyle, tooltip, icon, disabled = false, onClick }) => {
    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <div>
                    <Button
                        variant="secondary"
                        size="icon"
                        disabled={disabled}
                        onClick={onClick}
                        className={buttonStyle}
                    >
                        {icon}
                    </Button>
                </div>
            </TooltipTrigger>
            <TooltipContent>{tooltip}</TooltipContent>
        </Tooltip>
    )
}

export default CustomButtonWithTooltip