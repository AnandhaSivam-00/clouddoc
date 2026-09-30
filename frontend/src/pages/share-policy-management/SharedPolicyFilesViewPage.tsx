import React, { useEffect, useRef, useState } from "react";
import { useAppDispatch } from "../../hooks/redux-hooks";
import { verifyPolicyToken } from "../../features/policy-file-sharing/policyApi";
import { useNavigate, useParams } from "react-router-dom";
import { useIsMobile } from "../../components/ui/use-mobile";
import { Loader } from "lucide-react";
import { toast } from "../../components/ui/sonner";

const SharedPolicyFilesViewPage = () => {
    const isMobile = useIsMobile();
    const [otp, setOtp] = useState<string[]>(["", "", "", "", "", ""]);
    const [isVerifying, setIsVerifying] = useState(false);
    const inputsRef = useRef<(HTMLInputElement | null)[]>([]);

    const { fileId } = useParams<{ fileId: string }>();

    // Auto focus first input
    useEffect(() => {
        inputsRef.current[0]?.focus();
    }, []);

    const handleChange = (value: string, index: number) => {
        if (!/^[0-9a-zA-Z]?$/.test(value)) return; // allow only alphanumeric

        const newOtp = [...otp];
        newOtp[index] = value;
        setOtp(newOtp);

        // Move to next input
        if (value && index < otp.length - 1) {
            inputsRef.current[index + 1]?.focus();
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, index: number) => {
        // Backspace → go previous
        if (e.key === "Backspace" && !otp[index] && index > 0) {
            inputsRef.current[index - 1]?.focus();
        }
    };

    const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
        e.preventDefault();

        const pastedData = e.clipboardData
            .getData("text")
            .trim()
            .slice(0, otp.length)
            .split("");

        if (pastedData.length === 0) return;

        const newOtp = [...otp];

        pastedData.forEach((char, idx) => {
            if (/^[0-9a-zA-Z]$/.test(char)) {
                newOtp[idx] = char;
            }
        });

        setOtp(newOtp);

        // Focus last filled input
        const lastIndex = Math.min(pastedData.length - 1, otp.length - 1);
        inputsRef.current[lastIndex]?.focus();
    };
    const dispatch = useAppDispatch()

    const navigate = useNavigate()

    const handleVerify = async () => {
        const token = otp.toString().replaceAll(",", "")
        if (token.length !== 6) {
            toast.error("Please enter all 6 characters");
            return;
        }

        setIsVerifying(true);
        try {
            const res = await dispatch(verifyPolicyToken({ fileId: fileId!, token }))

            if (verifyPolicyToken.fulfilled.match(res)) {
                navigate(`/file-view/${fileId}`, { 
                    state: { 
                        fileName: res.payload.data.fileName, 
                        documentType: res.payload.data.fileType, 
                        sharedFile: false, 
                        policyFile: res.payload.data 
                    },
                    replace: true 
                })
            }
            if (verifyPolicyToken.rejected.match(res)) {
                toast.error(res.payload || "Verification failed");
            }
        } finally {
            setIsVerifying(false);
        }
    }

    return (
        <div 
            className={`text-white flex justify-center items-center w-full min-h-screen flex-col gap-8 ${isMobile ? 'px-4 py-8' : 'p-0'}`}
            style={{ background: 'var(--theme-bg-page)' }}
        >
            {/* Header */}
            <div className={`text-center ${isMobile ? 'max-w-sm' : 'max-w-md'}`}>
                <h1 className={`font-bold text-[var(--theme-text-primary)] mb-2 ${isMobile ? 'text-2xl' : 'text-3xl'}`}>
                    Verify Policy Token
                </h1>
                <p className={`text-[var(--theme-text-secondary)] ${isMobile ? 'text-sm' : 'text-base'}`}>
                    Enter the 6-character token sent to your email
                </p>
            </div>

            {/* OTP Input Container */}
            <div className={`flex gap-2 justify-center flex-wrap ${isMobile ? 'gap-1.5' : 'gap-3'}`}>
                {otp.map((value, index) => (
                    <input
                        key={index}
                        ref={(el) => {
                            if (el) inputsRef.current[index] = el;
                        }}
                        type="text"
                        value={value}
                        maxLength={1}
                        onChange={(e) => handleChange(e.target.value, index)}
                        onKeyDown={(e) => handleKeyDown(e, index)}
                        onPaste={handlePaste}
                        disabled={isVerifying}
                        className={`bg-[#1a1a2e]/60 text-white text-center border-2 border-white/20 rounded-lg outline-none focus:ring-2 focus:ring-[var(--theme-accent)] focus:border-transparent transition-all font-bold ${
                            isMobile 
                                ? 'w-12 h-12 text-xl' 
                                : 'w-16 h-16 text-3xl'
                        } ${value ? 'bg-[#1a1a2e]/80 border-[var(--theme-accent)]/50' : ''}`}
                        placeholder="•"
                    />
                ))}
            </div>

            {/* Verify Button */}
            <button
                onClick={handleVerify}
                disabled={isVerifying || otp.some(val => !val)}
                className={`font-semibold text-white rounded-xl transition-all flex items-center justify-center gap-2 ${
                    isMobile 
                        ? 'w-full max-w-sm h-11 text-sm' 
                        : 'px-8 h-12 text-base'
                } ${isVerifying || otp.some(val => !val) ? 'opacity-60 cursor-not-allowed' : 'hover:opacity-90 cursor-pointer'}`}
                style={{
                    backgroundColor: 'var(--theme-accent)',
                }}
            >
                {isVerifying ? (
                    <>
                        <Loader className="w-4 h-4 animate-spin" />
                        Verifying...
                    </>
                ) : (
                    <p>Verify Token</p>
                )}
            </button>

            {/* Info Box */}
            <div className={`bg-white/5 border border-white/10 rounded-lg p-4 text-[var(--theme-text-secondary)] text-center ${isMobile ? 'w-full max-w-sm text-xs' : 'max-w-md text-sm'}`}>
                <p className="font-semibold text-[var(--theme-text-primary)] mb-2">Token Information:</p>
                <ul className="space-y-1">
                    <li>• Check your email for the verification token</li>
                    <li>• Token is case-sensitive</li>
                    <li>• You can paste the token directly</li>
                </ul>
            </div>
        </div>
    );
};

export default SharedPolicyFilesViewPage;

