import React from 'react'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../../../components/ui/dialog'
import { Construction, Mail, MailCheck, MessageCircle, MessageCircleHeart } from 'lucide-react'
import { Button } from '../../../components/ui/button'

export type TwoFAProps = {
    showManage2FA: boolean,
    setShowManage2FA: React.Dispatch<React.SetStateAction<boolean>>,
    setTwoFAMethod: React.Dispatch<React.SetStateAction<"email" | "sms">>,
    twoFAMethod: "email" | "sms"
}

const TwoFA = (props: TwoFAProps) => {
    const { setShowManage2FA, showManage2FA, setTwoFAMethod, twoFAMethod } = props
    return (
        <Dialog open={showManage2FA} onOpenChange={setShowManage2FA}>
            <DialogContent className="bg-[#1a1a2e] border-white/10 text-white max-w-md">
                <DialogHeader>
                    <DialogTitle>Manage Two-Factor Authentication</DialogTitle>
                    <DialogDescription className="text-gray-400">
                        Choose how you want to receive authentication codes
                    </DialogDescription>
                </DialogHeader>

                {/* Selection cards */}
                <div className="grid grid-cols-2 gap-4 mt-4">

                    {/* Email */}
                    <button
                        type="button"
                        onClick={() => setTwoFAMethod("email")}
                        className={`p-4 rounded-xl border transition-all text-left
          ${twoFAMethod === "email"
                                ? "border-[#FF7619] bg-[#FF7619]/10 shadow-[0_0_0_1px_rgba(255,118,25,0.4)]"
                                : "border-white/10 hover:bg-white/5"
                            }`}
                    >

                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-lg bg-emerald-500/20 flex items-center justify-center">
                                {
                                    twoFAMethod === "email" ? (<MailCheck className="w-5 h-5 text-blue-400" />) : (<Mail className="w-5 h-5 text-blue-400" />)
                                }

                            </div>
                            <div>

                                <p className="font-medium text-white">Email</p>
                                <p className="text-xs text-gray-400">
                                    Receive codes via email
                                </p>
                            </div>
                        </div>


                    </button>

                    {/* SMS */}
                    <button
                        type="button"
                        style={{ cursor: "none" }}
                        // onClick={() => setTwoFAMethod("sms")}
                        className={`relative p-4 rounded-xl border text-left overflow-hidden
    border-white/10 bg-white/5 cursor-not-allowed
  `}
                    >
                        <div className="flex items-center gap-3" style={{ filter: "blur(2px)" }}>
                            <div className="w-10 h-10 rounded-lg bg-emerald-500/20 flex items-center justify-center">
                                {
                                    twoFAMethod === "sms" ? (<MessageCircleHeart className="w-5 h-5 text-green-400" />) : (<MessageCircle className="w-5 h-5 text-green-400" />)
                                }

                            </div>
                            <div>
                                <p className="font-medium text-white">SMS</p>
                                <p className="text-xs text-gray-400">
                                    Receive codes via text message
                                </p>
                            </div>
                        </div>
                        <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px] flex items-center  justify-center" style={{ cursor: "none" }}>
                            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/70 border border-white/10">
                                <Construction className="w-4 h-4 text-yellow-400" />
                                <span className="text-xs font-medium text-yellow-400">
                                    Under Construction
                                </span>
                            </div>
                        </div>
                    </button>
                </div>

                <DialogFooter className="mt-6">
                    <Button
                        variant="outline"
                        onClick={() => setShowManage2FA(false)}
                        className="border-white/10 text-gray-400 hover:bg-white/10 cursor-pointer"
                    >
                        Cancel
                    </Button>

                    <Button
                        onClick={() =>
                            setShowManage2FA(false)}
                        className="bg-[#FF7619] hover:bg-[#ff8b3d] cursor-pointer"
                    >
                        Save
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>

    )
}

export default TwoFA