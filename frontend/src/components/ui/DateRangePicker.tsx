import { useEffect, useRef, useState } from "react";
export type DateRange = [Date, Date];

export const presets = [
    {
        label: "Today",
        get: (): DateRange => {
            const d = new Date();
            return [d, d];
        },
    },
    {
        label: "Yesterday",
        get: (): DateRange => {
            const d = new Date();
            d.setDate(d.getDate() - 1);
            return [d, d];
        },
    },
    {
        label: "Last 7 Days",
        get: (): DateRange => {
            const end = new Date();
            const start = new Date();
            start.setDate(end.getDate() - 6);
            return [start, end];
        },
    },
    {
        label: "Last 30 Days",
        get: (): DateRange => {
            const end = new Date();
            const start = new Date();
            start.setDate(end.getDate() - 30);
            return [start, end];
        },
    },
    {
        label: "This Month",
        get: (): DateRange => {
            const now = new Date();
            return [
                new Date(now.getFullYear(), now.getMonth(), 1),
                new Date(),
            ];
        },
    },
    {
        label: "Last Month",
        get: (): DateRange => {
            const now = new Date();
            return [
                new Date(now.getFullYear(), now.getMonth() - 1, 1),
                new Date(now.getFullYear(), now.getMonth(), 0),
            ];
        },
    },
];

const formatInput = (date: Date) =>
    date.toLocaleDateString("en-IN", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    });

const toInputDate = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

const fromInputDate = (dateString: string): Date => {
    const [year, month, day] = dateString.split('-').map(Number);
    return new Date(year, month - 1, day);
};

export interface DateRangePickerProps {
    value: DateRange;
    open: boolean;
    onChange: (range: DateRange) => void;
    onOpenChange: (open: boolean) => void;
}

const isSameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

const isSameRange = (a: DateRange, b: DateRange) =>
    isSameDay(a[0], b[0]) && isSameDay(a[1], b[1]);

export default function DateRangePicker({
    value = presets[3].get(),
    open,
    onChange,
    onOpenChange,
}: DateRangePickerProps) {
    const wrapperRef = useRef<HTMLDivElement>(null);
    const [isMobile, setIsMobile] = useState(false);

    /* Detect mobile */
    useEffect(() => {
        const checkMobile = () => setIsMobile(window.innerWidth < 768);
        checkMobile();
        window.addEventListener("resize", checkMobile);
        return () => window.removeEventListener("resize", checkMobile);
    }, []);

    /* Click outside handler - only close on clicks outside wrapper */
    useEffect(() => {
        if (!open) return;

        const handleClickOutside = (e: MouseEvent) => {
            if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
                onOpenChange(false);
            }
        };

        // Add listener after a small delay to prevent immediate closure
        const timer = setTimeout(() => {
            document.addEventListener("click", handleClickOutside);
        }, 50);

        return () => {
            clearTimeout(timer);
            document.removeEventListener("click", handleClickOutside);
        };
    }, [open, onOpenChange]);

    const handlePresetClick = (presetRange: DateRange) => {
        onChange(presetRange);
        onOpenChange(false);
    };

    const PickerContent = () => (
        <div className="flex flex-col md:flex-row gap-4 w-full md:w-auto p-4">
            {/* Date inputs */}
            <div className="flex flex-col gap-3">
                <div>
                    <label className="text-sm font-medium text-gray-700 block mb-1">Start Date</label>
                    <input
                        type="date"
                        value={toInputDate(value[0])}
                        onChange={(e) => {
                            if (e.target.value) {
                                onChange([fromInputDate(e.target.value), value[1]]);
                            }
                        }}
                        className="border border-gray-300 rounded px-3 py-2 text-gray-700 w-full text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer bg-white"
                    />
                </div>

                <div>
                    <label className="text-sm font-medium text-gray-700 block mb-1">End Date</label>
                    <input
                        type="date"
                        value={toInputDate(value[1])}
                        onChange={(e) => {
                            if (e.target.value) {
                                onChange([value[0], fromInputDate(e.target.value)]);
                            }
                        }}
                        className="border border-gray-300 rounded px-3 py-2 text-gray-700 w-full text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer bg-white"
                    />
                </div>
            </div>

            {/* Presets */}
            <div className="flex flex-col gap-1 p-1">
                {presets.map((p) => {
                    const presetRange = p.get();
                    const selected = isSameRange(value, presetRange);

                    return (
                        <button
                            key={p.label}
                            onClick={() => handlePresetClick(presetRange)}
                            className={`text-left px-3 py-2 text-sm font-semibold rounded whitespace-nowrap transition cursor-pointer ${
                                selected
                                    ? "bg-emerald-500 text-white"
                                    : "hover:bg-blue-50 text-gray-700"
                            }`}
                        >
                            {p.label}
                        </button>
                    );
                })}
            </div>
        </div>
    );

    return (
        <div ref={wrapperRef} className="relative w-fit text-black z-50">
            {/* Trigger Button */}
            <button
                onClick={() => onOpenChange(!open)}
                className="border border-gray-300 rounded-2xl px-4 py-2 bg-white shadow-sm whitespace-nowrap text-sm hover:bg-gray-50 transition font-medium text-gray-900"
            >
                {formatInput(value[0])} to {formatInput(value[1])}
            </button>

            {/* Desktop Dropdown */}
            {open && !isMobile && (
                <div
                    className="absolute z-50 mt-2 rounded-lg border border-gray-200 bg-white p-4 shadow-xl"
                    style={{ 
                        top: '100%', 
                        left: 0, 
                        minWidth: 'fit-content',
                        maxWidth: 'calc(100vw - 2rem)',
                        transform: 'translateX(max(0px, min(0px, calc(100vw - 100% - 1rem))))'
                    }}
                >
                    <PickerContent />
                </div>
            )}

            {/* Mobile Modal */}
            {open && isMobile && (
                <>
                    <div
                        className="fixed inset-0 z-40 bg-black/50"
                        onClick={() => onOpenChange(false)}
                    />
                    <div className="fixed bottom-0 left-0 right-0 z-50 rounded-t-2xl bg-white p-6 shadow-2xl max-h-[80vh] overflow-y-auto">
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="text-lg font-semibold text-gray-900">Select Date Range</h2>
                            <button
                                onClick={() => onOpenChange(false)}
                                className="text-gray-500 hover:text-gray-700 text-2xl"
                            >
                                ×
                            </button>
                        </div>
                        <PickerContent />
                    </div>
                </>
            )}
        </div>
    );
}
