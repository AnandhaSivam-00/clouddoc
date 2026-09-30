import React, { Activity } from "react";
import { useSearchParams } from 'react-router-dom';
import { Folder, HelpCircle, Infinity as InfinityIcon, FileText, Calendar } from 'lucide-react';

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../../../components/ui/accordion';
import { useIsMobile } from '../../../components/ui/use-mobile';

import { ManageResourcesPermissionType, ManageUsersPermissionType } from '../../../features/permissions/permissionTypes';
import { FlowStateType } from '../types';

import { capabilities } from '../constants';

import { allUnderscoreToSpace, getInitials } from '../../../utils/textFormattor';
import { formatDateTime } from '../../../utils/datetimeFormattor';
import { GlassFileIcon, GlassFolderIcon } from "../../../assets/Icons/Icons";


interface Props {
  state: FlowStateType;
  updateState: (updates: Partial<FlowStateType>) => void;
}

const PreviewPanel: React.FC<Props> = ({ state, updateState }) => {
  const resources = state.selectedResources || [];
  const users = state.selectedUsers || [];
  const isMobile = useIsMobile();

  const [searchParams] = useSearchParams();
  const id = searchParams.get('id');
  const opt = searchParams.get('opt');

  const hasSelection = resources.length > 0 || users.length > 0;

  const toggleState = (id: string) => {
    const isResourceSelected = state.selectedResources.some(r => r.resourceId === id);
    const isUserSelected = state.selectedUsers.some(u => u._id === id);

    if(isResourceSelected) {
        const updated = state.selectedResources.filter(r => r.resourceId !== id);
        updateState({ selectedResources: updated });
    }
    else if(isUserSelected) {
        const updated = state.selectedUsers.filter(u => u._id !== id);
        updateState({ selectedUsers: updated });
    }
  }

  // To render Resource Card
  const renderResourceCard = (resource: ManageResourcesPermissionType) => (
    <div key={resource.resourceId} className={`relative border border-border rounded-lg ${isMobile ? 'p-2' : 'p-3'} bg-card mb-2 me-1`}>
        <Activity mode={`${!id ? 'visible' : 'hidden'}`}>
          <div 
            className={`absolute gap-1! ${isMobile ? 'w-4 h-4 p-1' : 'w-5 h-5 p-2'} bg-[#14141a] hover:bg-red-500/30 text-gray-400 hover:text-red-400 border border-slate-800 hover:border-red-400/70 -right-1 -top-1 flex justify-center items-center rounded-full cursor-pointer transition-color duration-300`}
            onClick={() => toggleState(resource.resourceId)}
          >
            <span className='mb-1'>x</span>
          </div>
        </Activity>
          <div className={`flex items-center gap-3 ${isMobile ? 'mb-1' : 'mb-2'}`}>
              <div className={`${isMobile ? 'w-6 h-6' : 'w-8 h-8'} p-1 rounded-md flex items-center justify-center ${resource.resourceType === 'folder'
                  ? 'bg-gradient-to-br from-orange-500/20 to-orange-600/20'
                  : 'bg-gradient-to-br from-blue-500/20 to-blue-600/20'
                  }`}>
                  {resource.resourceType === 'folder' ? (
                    <div className="z-10!">
                        <GlassFolderIcon height={"100%"} width={"100%"} uid={resource.resourceId + "pp"}/>
                    </div>
                  ) : (
                    <div className="z-10!">
                        <GlassFileIcon height={"100%"} width={"100%"} uid={resource.resourceId + "pp"}/>
                    </div>
                  )}
              </div>
              <span className={`${isMobile ? 'text-xs' : 'text-sm'} font-medium text-foreground truncate`}>{resource.resourceName}</span>
          </div>
       <div className={`${isMobile ? 'text-xs' : 'text-xs'} text-muted-foreground break-all bg-muted/50 ${isMobile ? 'p-1.5' : 'p-2'} rounded border border-border flex gap-3`}>
            <span>{resource?.createdBy?.name}</span> <span> • </span> <span>{resource?.org?.orgName || '-'}</span>
       </div>
    </div>
  );

  // To render User Card
  const renderUserCard = (user: ManageUsersPermissionType) => (
      <div key={user._id} className={`relative border border-border rounded-lg ${isMobile ? 'p-2' : 'p-3'} bg-card mb-2 me-1 flex items-center gap-3`}>
        <Activity mode={`${!id && opt === 'bulk' ? 'visible' : 'hidden'}`}>
          <div
              className={`absolute gap-1! ${isMobile ? 'w-4 h-4 p-1' : 'w-5 h-5 p-2'} bg-[#14141a] hover:bg-red-500/30 text-gray-400 hover:text-red-400 border border-slate-800 hover:border-red-400/70 -right-1 -top-1 flex justify-center items-center rounded-full cursor-pointer transition-color duration-300`}
              onClick={() => toggleState(user._id)}
          >
              <span className='mb-1'>x</span>
          </div>
        </Activity>
         <div className={`${isMobile ? 'w-6 h-6' : 'w-8 h-8'} rounded-full bg-gradient-to-br from-orange-500 to-purple-500 flex items-center justify-center shadow-lg shadow-slate-600/40`}>
            <span className={`text-white font-medium ${isMobile ? 'text-xs' : 'text-xs'}`}>
                {getInitials(user.name)}
            </span>
         </div>
         <div className="text-left overflow-hidden flex-1">
            <div className={`${isMobile ? 'text-xs' : 'text-sm'} font-medium text-foreground truncate pb-1`}>{user.name}</div>
            <div className={`${isMobile ? 'text-xs' : 'text-xs'} text-muted-foreground truncate flex flex-row justify-start items-center gap-2`}>
                <span className="truncate">{user.email}</span>
                {!isMobile && (
                  <>
                    <span>•</span> 
                    <span className="truncate">{user.orgName}</span>
                  </>
                )}
            </div>
            {isMobile && (
              <div className="text-xs text-muted-foreground truncate mt-0.5">
                {user.orgName}
              </div>
            )}
         </div>
      </div>
  );

  // To render Resources Accordion Item
  const renderResourcesAccordion = (isOpenDefault = false) => (
      resources.length > 0 && (
          <AccordionItem value="resources" className="border rounded-lg ps-4 pe-3 bg-card">
              <AccordionTrigger className="hover:no-underline py-3">
                  <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Selected Resources ({resources.length})</span>
              </AccordionTrigger>
              <AccordionContent>
                  <div className={`pt-2 space-y-2 ${isMobile ? 'max-h-[30vh]' : 'max-h-[40vh]'} overflow-y-auto ${isMobile ? 'pr-1' : 'pr-2'} [&::-webkit-scrollbar]:hidden [scrollbar-width:none]`}>
                      {resources.map(renderResourceCard)}
                  </div>
              </AccordionContent>
          </AccordionItem>
      )
  );

  // To render Users Accordion Item
  const renderUsersAccordion = () => (
      users.length > 0 && (
          <AccordionItem value="users" className="border rounded-lg ps-4 pe-3 bg-card">
              <AccordionTrigger className="hover:no-underline py-3">
                  <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Selected Users ({users.length})</span>
              </AccordionTrigger>
              <AccordionContent>
                  <div className={`pt-2 space-y-2 ${isMobile ? 'max-h-[30vh]' : 'max-h-[40vh]'} overflow-y-auto ${isMobile ? 'pr-1' : 'pr-2'} [&::-webkit-scrollbar]:hidden [scrollbar-width:none]`}>
                      {users.map(renderUserCard)}
                  </div>
              </AccordionContent>
          </AccordionItem>
      )
  );


  return (
    <div className={`flex flex-col ps-3 py-3 md:p-5 ${isMobile ? 'w-full p-4' : 'w-3/5'} ${!isMobile ? 'border-l border-white/10' : ''} relative bg-background/50 overflow-hidden`}>
      {!isMobile && <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-primary/20 to-transparent"></div>}
      
      {state.step === 4 && !isMobile && (
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none"></div>
      )}

      <h3 className={`${isMobile ? 'text-xs mb-4' : 'text-sm mb-6'} font-bold text-muted-foreground uppercase tracking-widest`}>
        {state.step === 2 ? 'Live Preview' : 'Selection Preview'}
      </h3>

      <div className={`flex-1 overflow-y-auto ${isMobile ? 'pe-1' : 'pe-2'} pt-1 min-h-0`}>
        {hasSelection ? (
          <div className="w-full space-y-4">
            {state.step === 1 && (
                <div className={`space-y-2 transition-all duration-500 ${isMobile ? 'max-h-[50vh]' : 'max-h-[60vh]'} overflow-y-auto ${isMobile ? 'pr-1' : 'pr-2'} [&::-webkit-scrollbar]:hidden [scrollbar-width:none]`}>
                    {resources.map(renderResourceCard)}
                </div>
            )}

            {state.step === 2 && (
                 <div className="space-y-4 transition-all duration-500">
                    <Accordion type="single" collapsible defaultValue="resources" className="w-full">
                        {renderResourcesAccordion(true)}
                    </Accordion>
                    
                    {users.length > 0 && (
                        <div className="animate-fade-in">
                            <h4 className={`${isMobile ? 'text-xs' : 'text-xs'} font-semibold text-muted-foreground uppercase tracking-wider mb-2`}>Selected Users</h4>
                            <div className={`${isMobile ? 'max-h-[30vh]' : 'max-h-[40vh]'} overflow-y-auto ${isMobile ? 'pr-1' : 'pr-2'} [&::-webkit-scrollbar]:hidden [scrollbar-width:none] space-y-2`}>
                                {users.map(renderUserCard)}
                            </div>
                        </div>
                    )}
                 </div>
            )}

             {state.step > 2 && (
                 <Accordion type="single" collapsible className="w-full space-y-4" defaultValue={state.step === 3 ? "users" : undefined}>
                    {renderResourcesAccordion()}
                    {renderUsersAccordion()}
                 </Accordion>
            )}

            {state.selectedCapabilities.length > 0 && (
                <div className={`${isMobile ? 'mt-4 pt-4' : 'mt-6 pt-6'} border-t border-border border-dashed`}>
                     <label className={`${isMobile ? 'text-xs' : 'text-[10px]'} font-bold text-muted-foreground uppercase mb-2 block`}>Capabilities Granted</label>
                     <div className="flex flex-wrap gap-2 transition-all duration-500">
                         {state.selectedCapabilities.map(capId => {
                             const cap = capabilities.find((c: any) => c.id === capId);
                             return cap ? (
                                 <span key={capId} className={`px-2 py-1 rounded-md bg-emerald-500/10 text-green-600 border border-blue-500/20 ${isMobile ? 'text-xs' : 'text-[10px]'} font-bold uppercase`}>
                                     {allUnderscoreToSpace(capId)}
                                 </span>
                             ) : null;
                         })}
                     </div>
                </div>
            )}

            {state.step === 4 && (
                <div className={`${isMobile ? 'mt-4' : 'mt-6'} space-y-3 ${isMobile ? 'pt-3' : 'pt-4'} border-t border-border border-dashed animate-fade-in`}>
                    <div className={`flex items-center justify-between ${isMobile ? 'text-xs' : 'text-xs'}`}>
                        <span className="text-muted-foreground">Override Parent</span>
                        <span className="text-foreground font-medium flex items-center gap-1">
                            <span className={`w-1.5 h-1.5 rounded-full ${state.overrideParent ? 'bg-primary' : 'bg-muted-foreground'}`}></span> 
                            {state.overrideParent ? 'Enabled' : 'Disabled'}
                        </span>
                    </div>
                    <div className={`flex items-center justify-between ${isMobile ? 'text-xs' : 'text-xs'}`}>
                        <span className="text-muted-foreground">Expiration</span>
                        <span className="text-foreground font-medium flex items-center gap-1">
                            {state.expirationDate ? (
                                <>
                                    <Calendar className={`${isMobile ? 'w-3 h-3' : 'w-3 h-3'} text-muted-foreground me-1`} />
                                    <span className={isMobile ? 'text-xs' : 'text-xs'}>
                                      {formatDateTime(new Date(state.expirationDate))}
                                    </span>
                                </>
                            ) : (
                                <>
                                    <InfinityIcon className={`${isMobile ? 'w-3 h-3' : 'w-3 h-3'} text-muted-foreground`} />
                                    Never
                                </>
                            )}
                        </span>
                    </div>
                </div>
            )}

          </div>
        ) : (
          <div className={`flex flex-col items-center justify-center ${isMobile ? 'h-48' : 'h-64'} text-center`}>
             <div className={`${isMobile ? 'w-12 h-12' : 'w-16 h-16'} rounded-full bg-muted/50 flex items-center justify-center ${isMobile ? 'mb-3' : 'mb-4'}`}>
                <Folder className={`${isMobile ? 'w-6 h-6' : 'w-8 h-8'} text-muted-foreground`} />
             </div>
             <p className={`text-muted-foreground ${isMobile ? 'text-xs' : 'text-sm'}`}>No items selected</p>
             <p className={`${isMobile ? 'text-xs' : 'text-xs'} text-muted-foreground mt-1`}>Select files or users to view details</p>
          </div>
        )}
      </div>
      
      {state.step === 1 && !isMobile && (
          <div className="mt-auto p-4 rounded-xl bg-emerald-500/10 border border-blue-500/20 flex items-start gap-3 animate-fade-in">
            <HelpCircle className="w-5 h-5 text-blue-500 mt-0.5" />
            <div>
                <h5 className="text-sm font-semibold text-white mb-1">Need help?</h5>
                <p className="text-xs text-white/80 leading-relaxed">
                    Admins can only grant permissions to resources they own or have "Full Control" over.
                </p>
            </div>
          </div>
      )}
      
      {state.step === 4 && !isMobile && (
           <p className="text-[10px] text-center text-muted-foreground mt-6 max-w-[200px] mx-auto animate-fade-in">
                Review the details above before granting final permission.
           </p>
      )}

    </div>
  );
};

export default PreviewPanel;