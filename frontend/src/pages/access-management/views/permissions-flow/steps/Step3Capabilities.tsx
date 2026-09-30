import React, { 
  useEffect, 
  useState,
  useCallback,
  Activity 
} from 'react';
import { Check, ChevronDown } from 'lucide-react';

import { toast } from '../../../../../components/ui/sonner';
import { Checkbox } from '../../../../../components/ui/checkbox';
import { useIsMobile } from '../../../../../components/ui/use-mobile';

import { CapabilityType, FlowStateType } from '../../../types';

import { capabilities, deselectedDependencies, sections, selectedDependencies } from '../../../constants';
import { infoToastStyle } from '../../../../../utils/toastBgColors';
import { Permissions } from '../../../../../utils/enums/permissions.enums';

interface Props {
  state: FlowStateType;
  updateState: (updates: Partial<FlowStateType>) => void;
}

const Step3Capabilities: React.FC<Props> = ({ state, updateState }) => {
  const isMobile = useIsMobile();
  
  // Checking the file and folder is there
  const haveFiles = state.selectedResources.some((r) => r.resourceType === 'file');
  const haveFolders = state.selectedResources.some((r) => r.resourceType === 'folder');

  const [expandedSection, setExpandedSection] = useState<'folder' | 'file' | 'admin'>(haveFolders ? 'folder' : 'file');

  // If the user selected both folder and file and selected the folder related capabilities, then again comes to the
  // previous step like the Step 1 and removed the folders, then again goes to the step 3, all the folder related
  // data are deleted
  useEffect(() => {
    if(!haveFolders) {
      const hasFolderCaps = state.selectedCapabilities.some((c: string) => c.startsWith('FOLDER_'));
      
      // Only dispatchs when something is removed
      if(hasFolderCaps) {
        updateState({
          selectedCapabilities: state.selectedCapabilities.filter((c: string) => c.startsWith('FOLDER_') ? false : true)
        })
      }
    }
  }, [haveFolders])
  
  const toggleCapability = useCallback((capId: string) => {
    const isSelected = state.selectedCapabilities.includes(capId);
    if(isSelected) {
      const dependencies = deselectedDependencies[capId] ?? [];
      const tobeRemove = new Set([capId, ...dependencies]);

      updateState({
        selectedCapabilities: state.selectedCapabilities.filter((c) => !tobeRemove.has(c)),
      });
    }
    else {
      const dependencies = selectedDependencies[capId] ?? [];
      const tobeSelect = new Set([capId, ...dependencies]);

      updateState({
        selectedCapabilities: [...new Set([...state.selectedCapabilities, ...tobeSelect])],
      });

      if(capId === Permissions.FILE_MANAGE_PERMISSIONS || capId === Permissions.FOLDER_MANAGE_PERMISSIONS) {
        toast.info('If you provide this permission to others, they will be able to manage the permissions you have granted to others as well.', infoToastStyle);
      }
    }
  }, [state.selectedCapabilities, updateState]);

  const toggleSelectAll = useCallback((checked: boolean) => {
      if(checked) {
          // If there are folders, select all capabilities
          // If no folders, select all capabilities except folder-related ones (including folder-related admin capabilities)
          const haveFolders = state.selectedResources.some((r) => r.resourceType === 'folder');

          const folderRelatedAdminCaps = ['FOLDER_DELETE', 'FOLDER_MANAGE_PERMISSIONS'];

          const capabilitiesToSelect = haveFolders
            ? capabilities.map((c: CapabilityType) => c.id)
            : capabilities.filter((c: CapabilityType) => c.category !== 'folder' && !folderRelatedAdminCaps.includes(c.id)).map((c: CapabilityType) => c.id);
          updateState({ selectedCapabilities: capabilitiesToSelect });
      }
      else {
          updateState({ selectedCapabilities: [] });
      }
  }, [haveFolders, updateState])

  return (
    <div className="flex flex-col h-full animate-slide-up overflow-hidden">
      <div className="flex justify-between items-center mb-6">
        <h3 className={`${isMobile ? 'text-base' : 'text-lg'} font-medium text-foreground`}>
          Select Capabilities
        </h3>
        <label 
          className="inline-flex items-center cursor-pointer select-none"
        >
          <Checkbox
            checked={state.selectedCapabilities.length === (haveFolders 
              ? capabilities.length 
              : capabilities.filter((c: CapabilityType) => c.category !== 'folder' && !['FOLDER_DELETE', 'FOLDER_MANAGE_PERMISSIONS'].includes(c.id)).length)}
            onCheckedChange={(checked: any) => toggleSelectAll(checked)}
          />
          <span className="ml-2 text-sm text-muted-foreground">
            Select All
          </span>
        </label>
      </div>

      <div className="space-y-4 flex-1 overflow-y-auto">
        {sections.map((section) => {
            const sectionCaps = capabilities.filter((c: CapabilityType) => c.category === section.id);
            const selectedCount = sectionCaps.filter((c: CapabilityType) => state.selectedCapabilities.includes(c.id)).length;
            const isExpanded = expandedSection === section.id;

            const shouldShow = section.id === 'folder' && haveFiles ? haveFolders : true;
            
            if (!shouldShow) return null;

            return (
              <Activity 
                mode={`${section.id === 'folder' && haveFiles ? (haveFolders ? 'visible' : 'hidden') : 'visible'}`}
                key={section.id}
              >
                <div key={section.id} className="border border-border rounded-xl overflow-hidden transition-all duration-500 select-none">
                    <button
                        onClick={() => {
                            if(section.id === 'folder' && haveFiles && !haveFolders) {
                              setExpandedSection('folder');
                            } 
                            else {
                              setExpandedSection(isExpanded ? 'file' : section.id as any);
                            }
                        }}
                        className={`w-full ${isMobile ? 'px-4 py-3' : 'px-6 py-4'} flex items-center justify-between bg-muted/30 hover:bg-muted/50 transition-colors bg-white/5`}
                    >
                        <div className="flex items-center space-x-3">
                            <section.icon width={isMobile ? 22 : 24} height={isMobile ? 22 : 24} />
                            <span className={`font-medium text-foreground ${isMobile ? 'text-sm' : ''}`}>{section.label}</span>
                            {selectedCount > 0 && (
                                <span className="bg-primary/20 text-primary text-xs px-2 py-0.5 rounded-full font-medium">
                                    {selectedCount} Selected
                                </span>
                            )}
                        </div>
                        <ChevronDown className={`w-5 h-5 text-muted-foreground transform transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                    </button>
                    
                    {isExpanded && (
                        <div className={`${isMobile ? 'max-h-[50vh]' : 'max-h-[40vh]'} bg-white/5 grid ${isMobile ? 'grid-cols-1 p-4' : 'grid-cols-2 p-6'}  gap-3 bg-card animate-fade-in overflow-y-scroll [&::-webkit-scrollbar]:hidden [scrollbar-width:none]`}>
                            {sectionCaps.length === 0 ? <p className="text-muted-foreground text-sm italic">No options available.</p> : 
                            sectionCaps.map((cap: CapabilityType) => {
                                const isChecked = state.selectedCapabilities.includes(cap.id);

                                // Remove the folder related things on rendering if no folders are seletced
                                if(!haveFolders && (cap.category === 'folder' || ['FOLDER_DELETE', 'FOLDER_MANAGE_PERMISSIONS'].includes(cap.id))) {
                                  return null;
                                }

                                return (
                                    <label
                                        key={cap.id}
                                        className={`bg-white/5 hover:border-white/50 relative flex items-start ${isMobile ? 'p-3' : 'p-4'} select-none border rounded-lg cursor-pointer transition-all duration-300 shadow-sm group
                                        ${isChecked ? 'border-primary bg-primary/5' : 'border-border'}`}
                                    >
                                    <div className="flex items-center self-start h-5 mt-0.5 shrink-0">
                                      <input
                                        type="checkbox"
                                        checked={isChecked}
                                        onChange={() => toggleCapability(cap.id)}
                                        className="sr-only peer"
                                      />
                                      <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${isChecked
                                          ? 'bg-[#FF7619] border-[#FF7619]'
                                          : 'bg-[#FF7619]/10 border-[#FF7619]/50'}`}>
                                        {isChecked && (
                                          <Check
                                            className="text-white w-3.5 h-3.5"
                                            strokeWidth={3}
                                          />
                                        )}
                                      </div>
                                    </div>
                                        <div className="ml-3 text-sm flex-1 min-w-0">
                                            <span className={`block font-semibold ${isMobile ? 'text-sm' : ''} ${isChecked ? 'text-primary' : 'text-foreground'}`}>
                                                {cap.name}
                                            </span>
                                            <span className={`block text-muted-foreground ${isMobile ? 'text-xs' : 'text-xs'} mt-1 leading-relaxed`}>
                                                {cap.description}
                                            </span>
                                        </div>
                                    </label>
                                )
                              })}
                        </div>
                    )}
                </div>
              </Activity>
            )
        })}
      </div>
    </div>
  );
};

export default Step3Capabilities;
