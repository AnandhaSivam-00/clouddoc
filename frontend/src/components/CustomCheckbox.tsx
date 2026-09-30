import { Check } from 'lucide-react'
import React, { JSX } from 'react'

interface Props {
    isSelected: boolean;
    onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

const CustomCheckbox: React.FC<Props> = ({ isSelected, onChange }): JSX.Element =>{
    return (
        <>
            <input
                type="checkbox"
                checked={isSelected}
                onChange={onChange}
                className="sr-only peer"
            />
            <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors`}
                style={{
                    backgroundColor: isSelected ? 'var(--theme-accent)' : 'var(--theme-bg-secondary)',
                    borderColor: isSelected ? 'var(--theme-accent)' : 'var(--theme-border-secondary)',
                }}>
                {isSelected && (
                    <Check
                        className="text-white w-3.5 h-3.5"
                        strokeWidth={3}
                    />
                )}
            </div>
        </>
    )
}

export default CustomCheckbox