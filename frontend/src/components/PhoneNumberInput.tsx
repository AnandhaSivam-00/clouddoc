import React from "react"
import PhoneInput from "react-phone-number-input"
import "react-phone-number-input/style.css"
import {
    Country,
    getCountryCallingCode,
} from "react-phone-number-input"
import labels from "react-phone-number-input/locale/en"
import flags from "react-phone-number-input/flags"
import { Input } from "./ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger } from "./ui/select"
import { cn } from "./ui/utils"
import { Label } from "./ui/label"

type InputProps = {
    value?: string
    onChange?: (value?: string) => void
    disable: boolean
} & React.InputHTMLAttributes<HTMLInputElement>

export const CustomInput = React.forwardRef<HTMLInputElement, InputProps>(
    ({ value, onChange, className, ...props }, ref) => {
        return (
            <Input
                {...props}
                ref={ref}
                type="tel"
                inputMode="numeric"
                value={value}
                onChange={(e) => {
                    onChange?.(e.target.value)
                }}
                className={cn(
                    "bg-white/5 border-white/10 text-white placeholder:text-gray-500 h-12 rounded-xl focus:border-[#FF7619] w-full",
                    className
                )}
            />
        )
    }
)

CustomInput.displayName = "CustomInput"

type Props = {
    value?: string | undefined
    defaultValue?: string;
    onChange?: (value: string) => void
    error?: string
    disable?: boolean
    name?: string
}


type CountryComponentProps = {
    value?: Country
    onChange: (country: Country) => void,
    options: { value: Country | undefined; label: string }[],
    disabled: boolean
}

export const CountryComponent = ({
    value,
    onChange,
    options,
    disabled,
}: CountryComponentProps) => {
    const Flag = value ? (flags[value] as any) : null

    return (
        <Select value={value} onValueChange={(val) => onChange(val as Country)} disabled={disabled}>
            <SelectTrigger
                className={cn(
                    "h-12! w-auto bg-white/5 border-white/10 text-white rounded-xl focus:border-[#FF7619]",
                    disabled && "cursor-not-allowed opacity-50"
                )}
            >
                <div className="flex items-center gap-2 min-w-0">
                    {Flag && <Flag className="w-5 h-4 rounded-sm shrink-0" />}
                    <span className="text-sm truncate">
                        {value ? `+${getCountryCallingCode(value)}` : "+—"}
                    </span>
                </div>
            </SelectTrigger>

            <SelectContent className="bg-[#1a1a2e] border-white/10 text-white">
                {options
                    .filter((x) => x.value)
                    .map((option) => {
                        const country = option.value as Country
                        const CountryFlag = flags[country] as any

                        return (
                            <SelectItem
                                key={country}
                                value={country}
                            >
                                <div className="flex items-center justify-between gap-3 w-full">
                                    <div className="flex items-center gap-3">
                                        {CountryFlag && (
                                            <CountryFlag className="w-5 h-4 rounded-sm" />
                                        )}
                                        <span className="text-sm">{labels[country]}</span>
                                    </div>

                                    <span className="text-muted-foreground text-sm">
                                        +{getCountryCallingCode(country)}
                                    </span>
                                </div>
                            </SelectItem>
                        )
                    })}
            </SelectContent>
        </Select>
    )
}


const PhoneNumberInput: React.FC<Props> = ({ value, onChange, error, disable = false, name, defaultValue }) => {
    return (
        <div>
            <Label className="text-gray-300 mb-2 block font-medium">Phone Number</Label>

            <PhoneInput
                defaultCountry="IN"
                defaultValue={defaultValue}
                name={name}
                value={value}
                disabled={disable}
                onChange={(val) => onChange?.(val || "")}
                inputComponent={CustomInput}
                countrySelectComponent={CountryComponent}
                className={cn(
                    "flex gap-2",
                    error ? "phone-error input-error rounded-xl" : "",
                    disable ? "text-gray-500 " : "text-white"
                )}
                placeholder="Enter phone number"
            />

            {error && <p className="text-red-400 text-[0.7rem] mt-1">{error}</p>}
        </div>
    )
}

export default PhoneNumberInput
