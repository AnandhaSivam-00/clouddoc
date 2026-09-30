import { useState, useEffect, FC } from 'react';

interface Props {
    date: Date | string | null | undefined;
    formatter: (date: Date | any) => string;
    updateInterval?: number;
    className?: string;
};

const LiveTime: FC<Props> = ({ date, formatter, updateInterval, className }) => {
    const [timeString, setTimeString] = useState<string>('');

    useEffect(() => {
        if(!date) {
            setTimeString('');
            return;
        }

        const dateObj = typeof date === 'string' ? new Date(date) : date;

        // Safety check for invalid dates
        if(isNaN(dateObj.getTime())) {
            try {
                setTimeString(formatter(date));
            }
            catch (error) {
                setTimeString('');
            }
            return;
        }

        const update = () => {
            setTimeString(formatter(date));
        };

        update(); // first time exceute only

        let intervalTime = updateInterval;
        if(!intervalTime) {
            const now = new Date();
            const diffInSeconds = Math.abs((now.getTime() - dateObj.getTime()) / 1000);

            if(diffInSeconds < 60) {
                intervalTime = 5000; // Update every 5 seconds for "Just now" to be responsive
            }
            else if(diffInSeconds < 3600) {
                intervalTime = 30000; // Update every 30 seconds for recent hours
            }
            else {
                intervalTime = 60000; // Update every minute
            }
        }

        const intervalId = setInterval(update, intervalTime);
        return () => clearInterval(intervalId);
    }, [date, formatter, updateInterval]);

    if(!date) return null;

    return <span className={className}>{timeString}</span>;
};

export default LiveTime;
