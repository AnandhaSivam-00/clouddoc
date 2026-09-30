import { JSX, Activity } from "react";
import { ArrowLeft, ArrowRight, CheckCircle, Loader } from "lucide-react";

import { Button } from "../../../../components/ui/button";
import { Sheet, SheetContent } from "../../../../components/ui/sheet";
import { useIsMobile } from "../../../../components/ui/use-mobile";

import PreviewPanel from "../../components/PreviewPanel";
import StepIndicator from "../../components/StepIndicator";
import Step1Resources from "./steps/Step1Resources";
import Step2Users from "./steps/Step2Users";
import Step3Capabilities from "./steps/Step3Capabilities";
import Step4Additional from "./steps/Step4Additional";

import { usePermissionsFlow } from "../../hooks/usePermissionsFlow";

export const PermissionsFlow = (): JSX.Element => {
    const isMobile = useIsMobile();

    const {
        flowState,
        isLoading,
        isPending,
        isGranting,
        isPreviewOpen,
        isUpdateMode,
        id,
        opt,
        isNextDisabled,
        setIsPreviewOpen,
        updateState,
        nextStep,
        prevStep,
        startTransition
    } = usePermissionsFlow();

    return (
        <div
            className={`w-full h-full flex flex-col bg-[var(--theme-bg-card)] backdrop-blur-xl rounded-2xl p-2 border border-[var(--theme-border-primary)] overflow-hidden transition-all duration-300 ${(isLoading || isPending) ? 'blur-lg cursor-not-allowed' : 'blur-none'}`}
        >
            <div className={`flex ${isMobile ? 'flex-col' : 'flex-row'} flex-1 overflow-hidden`}>
                {/* Left Content Area */}
                <div className={`w-full md:w-3/5 p-2 sm:p-8 flex flex-col ${isMobile ? 'border-b' : 'border-r'} border-[var(--theme-border-primary)] bg-[var(--theme-bg-card)] overflow-y-auto bg-card`}>

                    {/* FAB for Mobile */}
                    {isMobile && (
                        <div className='w-full flex justify-end'>
                            <Button
                                variant="outline"
                                className="w-auto h-auto shadow-lg shadow-slate-700/30 flex items-center justify-center text-xs! mb-2! p-2 md:p-3 md:mb-0! md:text-base!"
                                onClick={() => setIsPreviewOpen(true)}
                                aria-label="Open preview panel"
                            >
                                Preview
                            </Button>
                        </div>
                    )}

                    {/* Step Progress */}
                    <StepIndicator
                        currentStep={flowState.step}
                        onStepClick={(step) => startTransition(() => updateState({ step }))}
                    />

                    {/* Step Content */}
                    <div className="flex-1 mt-2">
                        <Activity mode={`${flowState.step === 1 ? 'visible' : 'hidden'}`}>
                            <Step1Resources state={flowState} updateState={updateState} />
                        </Activity>
                        <Activity mode={`${flowState.step === 2 ? 'visible' : 'hidden'}`}>
                            <Step2Users state={flowState} updateState={updateState} />
                        </Activity>
                        <Activity mode={`${flowState.step === 3 ? 'visible' : 'hidden'}`}>
                            <Step3Capabilities state={flowState} updateState={updateState} />
                        </Activity>
                        <Activity mode={`${flowState.step === 4 ? 'visible' : 'hidden'}`}>
                            <Step4Additional state={flowState} updateState={updateState} />
                        </Activity>
                    </div>

                    {/* Navigation Buttons */}
                    <div className="hidden md:flex justify-between items-center mt-4 pt-6 border-t border-[var(--theme-border-primary)]">
                        <Button
                            variant="outline"
                            onClick={prevStep}
                            className="px-6 cursor-pointer shadow-lg shadow-slate-700/30"
                            disabled={((flowState.step === 3 && opt === 'single') || (flowState.step === 2 && opt === 'bulk' && !!id)) || false}
                        >
                            {flowState.step === 1 ? 'Cancel' : (
                                <>
                                    <ArrowLeft className="w-4 h-4 mr-2" /> Previous
                                </>
                            )}
                        </Button>

                        <Button
                            onClick={nextStep}
                            disabled={isNextDisabled || isGranting}
                            className={`${isMobile ? 'w-full' : ''} px-8 shadow-lg shadow-slate-700/30 cursor-pointer`}
                            style={
                                flowState.step === 4
                                    ? {
                                        backgroundColor: '#FF7619',
                                        boxShadow: '0 0 20px rgba(255, 118, 25, 0.4), 0 0 40px rgba(255, 118, 25, 0.2)',
                                        color: '#fff'
                                    }
                                    : undefined
                            }
                        >
                            {isGranting ? (
                                <>
                                    <Loader className="w-4 h-4 mr-2 animate-spin" />
                                    {isUpdateMode ? 'Updating...' : 'Granting...'}
                                </>
                            ) : flowState.step === 4 ? (
                                <>
                                    {isUpdateMode ? 'Update Permission' : 'Grant Permission'}
                                    <CheckCircle className="w-4 h-4 ml-2" />
                                </>
                            ) : (
                                <>
                                    Next Step
                                    <ArrowRight className="w-4 h-4 ml-2" />
                                </>
                            )}
                        </Button>
                    </div>
                </div>

                {/* Right Preview Panel (Desktop) */}
                {!isMobile && (
                    <PreviewPanel state={flowState} updateState={updateState} />
                )}

                {/* Mobile Preview Sheet */}
                {isMobile && (
                    <Sheet open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
                        <SheetContent side="right" className="w-full p-0 border-none">
                            <PreviewPanel state={flowState} updateState={updateState} />
                        </SheetContent>
                    </Sheet>
                )}
            </div>

            {/* Mobile Footer Navigation */}
            <div className="md:hidden! p-4 border-t border-[var(--theme-border-primary)] bg-[var(--theme-bg-page)] flex justify-between">
                <Button
                    variant="outline"
                    onClick={prevStep}
                    className="px-6 cursor-pointer shadow-lg shadow-slate-700/30"
                    disabled={((flowState.step === 3 && opt === 'single') || (flowState.step === 2 && opt === 'bulk' && !!id)) || false}
                >
                    {flowState.step === 1 ? 'Cancel' : (
                        <>
                            <ArrowLeft className="w-4 h-4 mr-2" /> Previous
                        </>
                    )}
                </Button>

                <Button
                    onClick={nextStep}
                    disabled={isNextDisabled || isGranting}
                    className="px-8 shadow-lg shadow-slate-700/30 cursor-pointer"
                    style={
                        flowState.step === 4
                            ? {
                                backgroundColor: '#FF7619',
                                boxShadow: '0 0 20px rgba(255, 118, 25, 0.4), 0 0 40px rgba(255, 118, 25, 0.2)',
                                color: '#fff'
                            }
                            : undefined
                    }
                >
                    {isGranting ? (
                        <>
                            <Loader className="w-4 h-4 mr-2 animate-spin" />
                            {isUpdateMode ? 'Updating...' : 'Granting...'}
                        </>
                    ) : flowState.step === 4 ? (
                        <>
                            {isUpdateMode ? 'Update Permission' : 'Grant Permission'}
                            <CheckCircle className="w-4 h-4 ml-2" />
                        </>
                    ) : (
                        <>
                            Next Step
                            <ArrowRight className="w-4 h-4 ml-2" />
                        </>
                    )}
                </Button>
            </div>

        </div>
    );
}
