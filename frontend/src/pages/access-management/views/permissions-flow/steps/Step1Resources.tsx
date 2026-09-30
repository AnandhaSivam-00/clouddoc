import React, { useState, useEffect, useRef, useCallback, useTransition } from 'react';
import { useDispatch } from 'react-redux';
import { Search, Folder, FileText, Filter } from 'lucide-react';

import { Input } from '../../../../../components/ui/input';
import { Select, SelectTrigger, SelectContent, SelectItem } from '../../../../../components/ui/select';
import CustomCheckbox from '../../../../../components/CustomCheckbox';
import { toast } from '../../../../../components/ui/sonner';
import { useIsMobile } from '../../../../../components/ui/use-mobile';
import CustomLoadingSpinner from '../../../../../components/CustomLoadingSpinner';
import NoDataFound from '../../../../../components/NoDataFound';

import { useAppSelector } from '../../../../../hooks/redux-hooks';

import { getResourcesHavingPermission } from '../../../../../features/permissions/permissionsApi';
import { 
  permissionError, 
  permissionMessage, 
  permissionsFlowPersist, 
  resourceList, 
  setPermissionsFlowPersist 
} from '../../../../../features/permissions/permissionsSlice';
import { selectedOrg } from '../../../../../features/auth/authSlice';

import { ManageResourcesPermissionType } from '../../../../../features/permissions/permissionTypes';
import { FilterStateType, FlowStateType } from '../../../types';
import { errorPermissionToastStyle } from '../../../../../utils/toastBgColors';
import { GlassFileIcon, GlassFolderIcon } from '../../../../../assets/Icons/Icons';
import { captializeFirstLetter } from '../../../../../utils/textFormattor';

interface Props {
  state: FlowStateType;
  updateState: (updates: Partial<FlowStateType>) => void;
}

const Step1Resources: React.FC<Props> = ({ state, updateState }) => {
  const dispatch = useDispatch();
  const isMobile = useIsMobile();
  const { data: resources, loading } = useAppSelector(resourceList);
  const { data: persistedData } = useAppSelector(permissionsFlowPersist);
  const error = useAppSelector(permissionError);
  const message = useAppSelector(permissionMessage);
  const selectedOrgId = useAppSelector(selectedOrg);

  const [, startTransition] = useTransition();

  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [filterState, setFilterState] = useState<Pick<FilterStateType, 'filterCategory' | 'searchTerm'>>({
    filterCategory: 'all',
    searchTerm: ''
  });

  const prevFilterString = useRef(JSON.stringify({ ...filterState, orgId: selectedOrgId }));

  // Debounce search term
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(filterState.searchTerm);
    }, 400);

    return () => clearTimeout(timer);
  }, [filterState.searchTerm]);

  // Fetch resources
  useEffect(() => {
    const currentFilterString = JSON.stringify({ ...filterState, orgId: selectedOrgId });
    const hasData = resources.length > 0;

    const hasFilterChanged = prevFilterString.current !== currentFilterString;
    prevFilterString.current = currentFilterString;

    if(hasData && !hasFilterChanged) {
      return;
    }

    try {
      dispatch(getResourcesHavingPermission({
        search: debouncedSearch || '',
        limit: 5,
        resourceType: filterState.filterCategory === 'all' ? undefined : filterState.filterCategory,
        ...(selectedOrgId && { orgId: selectedOrgId })
      }) as any);
    }
    catch(err) {
      toast.error(error?.message, errorPermissionToastStyle);
    }

  }, [debouncedSearch, filterState.filterCategory, dispatch, error, selectedOrgId]);

  // Load from persist store on mount
  useEffect(() => {
    if(persistedData.selectedResources) {
      updateState({ selectedResources: persistedData.selectedResources });
    }
  }, []);

  useEffect(() => {
    if(state.selectedResources.length > 0) {
      setPermissionsFlowPersist({ 
        ...persistedData, 
        selectedResources: state.selectedResources 
      })      
    }
  }, [state.selectedResources, persistedData]);

  const toggleResource = useCallback((resource: ManageResourcesPermissionType) => {
    const isSelected = state.selectedResources.some(r => r.resourceId === resource.resourceId);
    if(isSelected) {
      const updated = state.selectedResources.filter(r => r.resourceId !== resource.resourceId);
      updateState({ selectedResources: updated });
    } 
    else {
      updateState({ selectedResources: [...state.selectedResources, resource] });
    }
  }, [state.selectedResources, updateState]);

  return (
    <div className="flex flex-col h-full animate-slide-up min-w-0">
      <h3 className={`${isMobile ? 'text-base mb-4' : 'text-lg mb-6'} font-semibold text-foreground`}>
        Search a Folder/File
      </h3>
      
      {/* Search Bar */}
      <div className={`flex flex-row ${isMobile ? 'gap-3 mb-4' : 'items-center gap-2 mb-6'}`}>
        <div className="relative flex-1 min-w-0">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            className={`h-10 ${isMobile ? 'ps-10! text-sm' : 'ps-9! rounded-xl'} bg-muted/50 text-white/90`}
            placeholder="Type folder or file name..."
            type="text"
            value={filterState.searchTerm}
            onChange={(e) => setFilterState((prev) => ({ ...prev, searchTerm: e.target.value }))}
          />
        </div>
        <Select value={filterState.filterCategory} onValueChange={(value: string) => startTransition(() => {
          setFilterState((prev) => ({ ...prev, filterCategory: value }));
        })}>
          <SelectTrigger className="w-auto bg-[#1a1a2e]/60 border-white/10 text-white rounded-xl">
            {filterState.filterCategory === 'all' ? (
              <Filter className="w-4 h-4 mr-2" />
            ) : (filterState.filterCategory === 'folder' ? (
              <Folder className="w-5 h-5 mr-2" />
            ) : (
              <FileText className="w-5 h-5 mr-2" />
            ))}
          </SelectTrigger>
          <SelectContent className="bg-[#1a1a2e] border-white/10 text-white">
            <SelectItem value="all">All</SelectItem>
            <SelectItem value="folder">Folder</SelectItem>
            <SelectItem value="file">File</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className={`${isMobile ? 'flex-1 min-h-0' : 'max-h-[45vh]'} relative space-y-3 overflow-y-auto pr-2 [&::-webkit-scrollbar]:hidden [scrollbar-width:none]`}>
        {/* <div className='h-full absolute bg-black inset-0 mb-0! z-50 marquee-gradient'></div> */}
        <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3">
          Suggested Results
        </p>
        
        <CustomLoadingSpinner
          isTable={false}
          loading={loading}
          count={4}
          skHeight="h-15"
          gridStyle='gap-y-4!'
        />

        <NoDataFound
          isTable={false}
          dataLength={resources.length}
          loading={loading}
          customText={message!}
        />
        
        {!loading && resources.map((resource) => {
          const isSelected = state.selectedResources.some(r => r.resourceId === resource.resourceId);
          return (
            <label
              key={resource.resourceId}
              className={`block bg-white/5 rounded-lg p-3 border border-white/5 cursor-pointer transition-all duration-300 hover:border-white/50 ${
                isSelected ? 'bg-primary/5 border-primary/50' : 'bg-card border-border'
              }`}
              onChange={() => toggleResource(resource)}
            >
              <div className="flex items-start gap-4">
                <div className="shrink-0 mt-1">
                  <CustomCheckbox
                    isSelected={isSelected}
                    onChange={() => {}}
                  /> 
                </div>
                <div className="flex-1 min-w-0">
                  <div className="grid grid-cols-12">
                    <div className="col-span-10 flex flex-col">
                      <div className="flex items-center gap-2 mb-2">
                        <div className={`w-6 h-6 rounded-md flex items-center justify-center p-1 ${resource.resourceType === 'folder'
                          ? 'bg-gradient-to-br from-orange-500/25 to-orange-600/25'
                          : 'bg-gradient-to-br from-blue-500/20 to-blue-600/20'
                          }`}>
                          {resource.resourceType === 'folder' ? (
                            <GlassFolderIcon height={"100%"} width={"100%"} uid={resource.resourceId} />
                          ) : (
                            <GlassFileIcon height={"100%"} width={"100%"} uid={resource.resourceId} />
                          )}
                        </div>
                        <span className="font-semibold text-foreground text-sm md:text-base! truncate">
                          {resource.resourceName?.split('.')[0] ?? resource.resourceName}
                        </span>
                      </div>
                      <p className="text-xs! text-muted-foreground mb-1 break-all">
                        {resource.path.length === 0 ? "/" : (
                          resource.path.length > 2 ? `... / ${resource.path.slice(-4).map((p: { _id: string, name: string }) => p.name).join(" / ")}`: 
                          resource.path.map((p: { _id: string, name: string }) => p.name).join(" / ")
                        )}
                      </p>
                    </div>

                    <div className='col-span-2 flex flex-col justify-start items-end'>
                      <span className="text-foreground text-sm md:text-base! truncate">
                        {resource.resourceName?.split('.')[1] ?? ''}
                      </span>
                      {resource.category && resource.severity && (
                        <div className="flex items-center gap-1.5 text-xs! text-muted-foreground text-right text-wrap">
                          <span>{captializeFirstLetter(resource.category || undefined)}</span> 
                          <span>•</span>
                          <span>{captializeFirstLetter(resource.severity || undefined)}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </label>
          );
        })}
      </div>
    </div>
  );
};

export default Step1Resources;