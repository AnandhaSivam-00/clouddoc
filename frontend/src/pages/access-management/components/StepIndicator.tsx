import React, { Activity } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check } from 'lucide-react';
import { useIsMobile } from '../../../components/ui/use-mobile';

interface Props {
  currentStep: number;
  onStepClick: (step: number) => void;
}

const StepIndicator: React.FC<Props> = ({ currentStep, onStepClick }) => {
  const [searchParams] = useSearchParams();
  const id = searchParams.get('id');
  const isMobile = useIsMobile();

  const steps = [
    { num: 1, label: 'Select Resource' },
    { num: 2, label: 'Select User' },
    { num: 3, label: 'Permissions' },
    { num: 4, label: 'Review' },
  ];

  return (
    <div className={`flex items-center ${isMobile ? 'gap-2' : 'gap-4'} ${isMobile ? 'mb-6' : 'mb-8'} select-none`}>
      {steps.map((step, index) => {
        const isActive = currentStep === step.num;
        const isCompleted = currentStep > step.num;
        const isLast = index === steps.length - 1;

        return (
          <React.Fragment key={step.num}>
            <div 
              onClick={() => {
                if(isCompleted && !id) {
                  onStepClick(step.num)
                }
              }}
              className={`flex items-center ${isMobile ? 'gap-1' : 'gap-2'} cursor-pointer transition-all hover:opacity-80 ${isActive || isCompleted ? 'opacity-100' : 'opacity-50'}`}
            >
              <div className={`${isMobile ? 'w-8 h-8' : 'w-11 h-11'} p-0.5 flex items-center justify-center rounded-full transition-all duration-500 bg-transparent 
                ${isActive ? 'border! border-[var(--theme-accent)]!' : ''} 
                ${!isCompleted || id ? 'cursor-not-allowed' : ''}`}
              >
                <div
                  className={`${isMobile ? 'w-6 h-6' : 'w-8 h-8'} rounded-full flex items-center justify-center font-bold ${isMobile ? 'text-xs' : 'text-sm'} transition-all duration-500
                    ${
                      isActive
                        ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/20 scale-110'
                        : isCompleted
                        ? 'bg-gradient-to-br from-lime-300 to-emerald-800 shadow-lg shadow-slate-600/60 text-primary-foreground'
                        : 'bg-white/70 text-white'
                    }`}
                >
                  {isCompleted ? (
                    <Check className={`${isMobile ? 'w-3 h-3' : 'w-4 h-4'}`} />
                  ) : (
                    <p className='mb-0.5'>{step.num}</p>
                  )}
                </div>
              </div>
              <span
                className={`${isMobile ? 'text-xs' : 'text-sm'} font-medium ${isMobile ? 'hidden' : 'hidden sm:block'} transition-colors ${
                  isActive || isCompleted ? 'text-yellow-500' : 'text-yellow-800'
                }`}
              >
                {step.label}
              </span>
            </div>
            <Activity mode={`${isLast ? 'hidden' : 'visible'}`}>
              <div
                className={`h-[1px] ${isMobile ? 'w-8' : 'w-15'} rounded transition-colors duration-300 ${
                  isCompleted ? 'bg-primary' : 'border border-white/20 border-dashed'
                }`}
              ></div>
            </Activity>
          </React.Fragment>
        );
      })}
    </div>
  );
};

export default StepIndicator;