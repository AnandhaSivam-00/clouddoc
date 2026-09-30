import { useState, useCallback } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import {  
    Users, 
    Eye, 
    Trash2,  
    Search, 
    ListFilter
} from 'lucide-react';

import { Badge } from '../../../components/ui/badge';
import { Input } from '../../../components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '../../../components/ui/select';
import { Tooltip, TooltipTrigger, TooltipContent } from '../../../components/ui/tooltip';
import { toast } from '../../../components/ui/sonner';
import { Pagination } from '../../../components/ui/pagination';
import { useIsMobile } from '../../../components/ui/use-mobile';

import CustomLoadingSpinner from '../../../components/CustomLoadingSpinner';
import NoDataFound from '../../../components/NoDataFound';
import CustomButtonWithTooltip from '../../../components/CustomButtonWithTooltip';
import CustomPermissionErrorBlock from '../../../components/CustomPermissionErrorBlock';

import { GlassFileIcon, GlassFolderIcon } from '../../../assets/Icons/Icons';

import { useAppSelector, useAppDispatch } from '../../../hooks/redux-hooks';
import { useAccessFilters } from '../hooks/useAccessFilters';
import { authUser, selectedOrg } from '../../../features/auth/authSlice';

import { deleteResourcePermissions, getAllResourcePermissions } from '../../../features/permissions/permissionsApi';
import { 
    permissionError, 
    permissionMessage, 
    resourcesWithPermissionsList
} from '../../../features/permissions/permissionsSlice';

import { AccessDeleteModal } from '../modals/AccessDeleteModal';
import { ResourceMetadataModal } from '../modals/ResourceMetadataModal';

import { DeleteAccessModalType, FilterStateType, MetadataAccessModalType, OutletContextType } from '../types';
import { ResourcePermissionsType } from '../../../features/permissions/permissionTypes';
import { formatDateTime, formatTimestamp } from '../../../utils/datetimeFormattor';
import { captializeFirstLetter, formatUserNameToYou } from '../../../utils/textFormattor';
import { 
    errorPermissionToastStyle, 
    successPermissionToastStyle
} from '../../../utils/toastBgColors';


export function ResourceList() {
    const dispatch = useAppDispatch();
    const { data, loading, pagination } = useAppSelector(resourcesWithPermissionsList);
    const error = useAppSelector(permissionError);
    const message = useAppSelector(permissionMessage);
    const user = useAppSelector(authUser);
    const selectedOrgId = useAppSelector(selectedOrg);

    const { setSelectedResourceData } = useOutletContext<OutletContextType>();
    const isMobile = useIsMobile();
    const navigate = useNavigate();

    // Model states
    const [showDeleteModal, setShowDeleteModal] = useState<DeleteAccessModalType>({
        isOpen: false,
        resourceId: null,
        resourceName: null,
        resourceType: null
    });
    const [showMetadataModal, setShowMetadataModal] = useState<MetadataAccessModalType>({
        isOpen: false,
        resource: null
    });

    const initialFilterState: FilterStateType = {
        searchTerm: '',
        filterCategory: 'all',
        filterStatus: 'all',
        searchBy: 'all',
        sortKey: '-updatedAt',
        currentPage: 1,
        itemsPerPage: 10,
        currentOrg: selectedOrgId
    };

    const handleFetch = useCallback((state: FilterStateType) => {
        const statusFilter = state.filterStatus === 'all' ? undefined : state.filterStatus;
        dispatch(getAllResourcePermissions({
            page: state.currentPage,
            limit: state.itemsPerPage,
            sortKey: state.sortKey,
            search: state.searchTerm,
            searchBy: state.searchBy === 'all' ? undefined : state.searchBy,
            resourceType: state.filterCategory === 'all' ? undefined : state.filterCategory,
            ...(statusFilter && { status: statusFilter }),
            ...(state.currentOrg && { orgId: state.currentOrg })
        }));
    }, [dispatch]);

    const { filterState, updateFilter } = useAccessFilters<FilterStateType>({
        initialState: initialFilterState,
        onFetch: handleFetch,
        orgId: selectedOrgId,
        urlSync: {
            keyMap: {
                searchTerm: 'search',
                filterCategory: 'category',
                filterStatus: 'status',
                searchBy: 'searchBy',
                sortKey: 'sortKey',
                currentPage: 'page',
                itemsPerPage: 'limit',
                currentOrg: 'orgId',
            },
            defaults: {
                searchTerm: '', 
                filterCategory: 'all', 
                filterStatus: 'all',
                searchBy: 'all', 
                sortKey: '-updatedAt',
                currentPage: 1, 
                itemsPerPage: 5,
            },
        }
    });

    const filteredCategoryValues = ['folder', 'file'];
    const searchByOptions = [
        { value: 'creatorName', label: 'Creator Name' },
        { value: 'resourceName', label: 'Resource Name' },
        { value: 'updatorName', label: 'Updator Name' },
    ];
    const sortOptions = [
        { value: '-createdAt', label: 'Newest First' },
        { value: 'createdAt', label: 'Oldest First' },
        { value: '-updatedAt', label: 'Updated First' },
        { value: 'updatedAt', label: 'Updated Last' },
        { value: 'resourceName', label: 'Resource Name (A-Z)' },
        { value: '-resourceName', label: 'Resource Name (Z-A)' },
        { value: '-totalPermissions', label: 'Most Permissions' },
        { value: 'totalPermissions', label: 'Fewest Permissions' }
    ];

    const openSelectedResourceDetails = (resource: ResourcePermissionsType) => {
        setSelectedResourceData({
            resourceId: resource.resourceId,
            resourceName: resource.resourceName,
            resourceType: resource.resourceType
        });
        navigate(`/${user?.role}/access/${resource.resourceId}/details`);
    }

    const handleDeleteResourcePermissions = async () => {
        if(!showDeleteModal.resourceId || !showDeleteModal.resourceType) return;
        
        try {
            const response = await dispatch(deleteResourcePermissions({ 
                resourceId: showDeleteModal.resourceId, 
                resourceType: showDeleteModal.resourceType as 'folder' | 'file'
            })).unwrap();

            toast.success(`${response.data.revokedCount} permissions revoked successfully for ${response.data.revokedUsers.length} users.`, successPermissionToastStyle)
            
            setShowDeleteModal({
                isOpen: false,
                resourceId: null,
                resourceName: null,
                resourceType: null
            });
        } 
        catch(error) {
            const errorMessage = error instanceof Error ? error.message : 'An error occurred';
            toast.error(errorMessage, errorPermissionToastStyle);
            throw error;
        }
    };

    if(error) {
        return (
            <CustomPermissionErrorBlock 
                error={error as any} 
                className='w-full h-dvh!' 
            />
        )
    }

    return (
        <div className='w-full h-full'>
            <div className={`flex flex-col lg:flex-row! ${isMobile ? 'gap-3' : 'gap-4'} mb-6 justify-start items-center`}>
                <div className={`relative w-full ${isMobile ? '' : 'flex-1 sm:min-w-[250px] md:w-full lg:w-[60%]'}`}>
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
                    <Input
                        value={filterState.searchTerm}
                        onChange={(e) => updateFilter({ searchTerm: e.target.value })}
                        placeholder={filterState.searchBy === 'all' ? 'Search...' : `Search by ${searchByOptions.find(option => option.value === filterState.searchBy)?.label}...`}
                        className={`w-full pl-11 bg-[#1a1a2e]/60 border-white/10 text-white placeholder:text-gray-500 rounded-xl ${isMobile ? 'h-10 text-sm' : 'h-12'}`}
                    />
                </div>

                <div className="w-full lg:w-auto! inline-flex flex-row! flex-wrap gap-3 justify-start! items-start!">
                    <Select value={filterState.searchBy} onValueChange={(value: string) => updateFilter({ searchBy: value })}>
                        <SelectTrigger className="w-auto h-12 bg-[#1a1a2e]/60 border-white/10 text-white rounded-xl">
                            <Search className="w-4 h-4 mr-2" />
                            <SelectValue placeholder="Search By" />
                        </SelectTrigger>
                        <SelectContent className="bg-[#1a1a2e] border-white/10 text-white">
                            <SelectItem value="all">Search all</SelectItem>
                            {searchByOptions.map((option) => (
                                <SelectItem value={option.value} key={option.value}>
                                    {option.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    <Select value={filterState.filterCategory} onValueChange={(value: string) => updateFilter({ filterCategory: value })}>
                        <SelectTrigger className="w-auto h-12 bg-[#1a1a2e]/60 border-white/10 text-white rounded-xl">
                            <ListFilter className="w-4 h-4 mr-2" />
                            <SelectValue placeholder="Category" />
                        </SelectTrigger>
                        <SelectContent className="bg-[#1a1a2e] border-white/10 text-white">
                            <SelectItem value="all">All Categories</SelectItem>
                            {filteredCategoryValues.map((category) => (
                                <SelectItem value={category} key={category}>
                                    {captializeFirstLetter(category)}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    <Select value={filterState.sortKey} onValueChange={(value: string) => updateFilter({ sortKey: value })}>
                        <SelectTrigger className={`w-auto h-12 bg-[#1a1a2e]/60 border-white/10 text-white rounded-xl`}>
                            <ListFilter className="w-4 h-4 mr-2" />
                            <SelectValue placeholder="Sort By" />
                        </SelectTrigger>
                        <SelectContent className="bg-[#1a1a2e] border-white/10 text-white">
                            {sortOptions.map((option) => (
                                <SelectItem value={option.value} key={option.value}>
                                    {option.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            </div>

            {/* List of Folders and Accesses (Yellow in workflow) */}
            <div>
                <div className={`flex ${isMobile ? 'flex-col gap-3' : 'flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between'} mb-4`}>
                    <h2 className={`${isMobile ? 'text-lg' : 'text-xl'} font-semibold text-white`}>Resources You've Shared Permissions For</h2>
                    <div className="inline-flex justify-end items-center gap-3">
                        <span className={`text-gray-400 ${isMobile ? 'text-xs' : 'text-sm'}`}>Items per page:</span>
                        <Select value={filterState.itemsPerPage.toString()} onValueChange={(value: string) => updateFilter({ itemsPerPage: Number(value) })}>
                            <SelectTrigger className="w-18 h-8 bg-[#1a1a2e]/60 border-white/10 text-white rounded-lg">
                                <SelectValue placeholder="5" />
                            </SelectTrigger>
                            <SelectContent className="bg-[#1a1a2e] border-white/10 text-white w-auto">
                                <SelectItem value="5">5</SelectItem>
                                <SelectItem value="10">10</SelectItem>
                                <SelectItem value="20">20</SelectItem>
                                <SelectItem value="50">50</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>
                <div className="relative">
                    <div className="absolute inset-0 bg-gradient-to-r from-orange-500/10 to-purple-500/10 rounded-3xl blur-xl"></div>
                    <div className="relative bg-[#1a1a2e]/60 backdrop-blur-xl rounded-3xl p-2 sm:p-6 border border-white/10">
                        {/* Mobile card layout */}
                        {isMobile && (
                            <div className="space-y-3">
                                {data.length === 0 || loading ? (
                                    <>
                                        <CustomLoadingSpinner 
                                            isTable={false}
                                            loading={loading}
                                            gridStyle='gap-y-2'
                                        />
                                        <NoDataFound 
                                            isTable={false}
                                            dataLength={data.length}
                                            loading={loading}
                                            customText="Oops... No Resources Found!"
                                        />
                                    </>
                                ) : (
                                    data.map((resource) => (
                                        <div
                                            key={resource.resourceId}
                                            className="w-full rounded-2xl bg-[#111322]/80 border border-white/10 p-4 flex flex-col gap-3"
                                        >
                                            {/* Header: icon + name + type badge */}
                                            <button
                                                type="button"
                                                onClick={() => openSelectedResourceDetails(resource)}
                                                className="flex items-center gap-3 w-full text-left"
                                            >
                                                <div
                                                    className={`w-10 h-10 rounded-xl flex items-center justify-center ${resource.resourceType === 'folder'
                                                        ? 'bg-gradient-to-br from-orange-500/25 to-orange-600/25'
                                                        : 'bg-gradient-to-br from-blue-500/20 to-blue-600/20'
                                                        }`}
                                                >
                                                    {resource.resourceType === 'folder' ? (
                                                        <GlassFolderIcon height={24} width={24} uid={resource.resourceId} />
                                                    ) : (
                                                        <GlassFileIcon height={24} width={24} uid={resource.resourceId} />
                                                    )}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-white font-medium text-sm truncate">{resource.resourceName}</p>
                                                    <div className="mt-1">
                                                        <Badge
                                                            className={`capitalize font-medium text-[10px] px-2 py-0.5 ${resource.resourceType === 'folder'
                                                                ? 'bg-[#ff7619]/20! text-[#FF7619]! border-[#ff7619]/30!'
                                                                : 'bg-[#3b82f6]/20! text-[#3b82f6]! border-[#3b82f6]/30!'
                                                                }`}
                                                        >
                                                            {captializeFirstLetter(resource.resourceType)}
                                                        </Badge>
                                                    </div>
                                                </div>
                                            </button>

                                            {/* Middle: permissions + updator */}
                                            <div className="flex items-center justify-between text-xs text-gray-400">
                                                <div className="flex items-center gap-2">
                                                    <Users className="w-3 h-3" />
                                                    <span className="text-white font-medium text-sm">{resource.totalPermissions}</span>
                                                    <span>permissions</span>
                                                </div>
                                                <div className="flex items-center gap-1">
                                                    <span className="hidden xs:inline">By</span>
                                                    <span className="text-white text-xs truncate max-w-[120px]">
                                                        {formatUserNameToYou(resource.updatedBy.name, user?.firstName + " " + user?.lastName)}
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Footer: last updated + actions */}
                                            <div className="flex items-center justify-between pt-2 border-t border-white/5 text-xs text-gray-400">
                                                <div className="flex items-center gap-1">
                                                    <span>Updated</span>
                                                    <span className="text-white">{formatTimestamp(resource.updatedAt)}</span>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <CustomButtonWithTooltip 
                                                        buttonStyle="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center text-gray-300 hover:bg-white/10 hover:text-white"
                                                        tooltip="View Metadata"
                                                        icon={<Eye className="w-4 h-4" />}
                                                        onClick={() => setShowMetadataModal({
                                                            isOpen: true,
                                                            resource,
                                                        })}
                                                    />
                                                    <CustomButtonWithTooltip 
                                                        buttonStyle="w-8 h-8 rounded-lg bg-red-500/10 flex items-center justify-center text-red-400 hover:bg-red-500/20"
                                                        tooltip="Revoke all Permissions"
                                                        icon={<Trash2 className="w-4 h-4" />}
                                                        onClick={() => setShowDeleteModal({
                                                            isOpen: true,
                                                            resourceId: resource.resourceId,
                                                            resourceName: resource.resourceName,
                                                            resourceType: resource.resourceType,
                                                        })}
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        )}

                        {/* Desktop table layout */}
                        {!isMobile && (
                            <div className="overflow-x-auto rounded-2xl">
                                <table className="w-full min-w-max">
                                    <thead>
                                        <tr className="border-b border-white/5">
                                            <th className="text-left py-3 px-4 text-xs uppercase text-white font-semibold">Resource Name</th>
                                            <th className="text-left py-3 px-4 text-xs uppercase text-white font-semibold">Resource Type</th>
                                            <th className="text-left py-3 px-4 text-xs uppercase text-white font-semibold">Permissions</th>
                                            <th className="text-left py-3 px-4 text-xs uppercase text-white font-semibold">Updator Name</th>
                                            <th className="text-left py-3 px-4 text-xs uppercase text-white font-semibold">Last Updated</th>
                                            <th className="text-left py-3 px-4 text-xs uppercase text-white font-semibold">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {data.length === 0 || loading ? (
                                            <>
                                                <NoDataFound 
                                                    isTable={true} 
                                                    dataLength={data.length} 
                                                    loading={loading} 
                                                    customText="Oops... No Resources Found!"
                                                />
                                                <CustomLoadingSpinner 
                                                    isTable={true}
                                                    loading={loading}
                                                />
                                            </>
                                        ) : data.map((resource) => (
                                            <tr key={resource.resourceId} className="border-b border-white/5 hover:bg-white/5 transition-colors duration-300 group">
                                                <td
                                                    className="py-4 px-4 cursor-pointer group-hover:text-white!"
                                                    onClick={() => openSelectedResourceDetails(resource)}
                                                >
                                                    <div className="flex items-center gap-3">
                                                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${resource.resourceType === 'folder'
                                                            ? 'bg-gradient-to-br from-orange-500/25 to-orange-600/25'
                                                            : 'bg-gradient-to-br from-blue-500/20 to-blue-600/20'
                                                            }`}>
                                                            {resource.resourceType === 'folder' ? (
                                                                <GlassFolderIcon height={24} width={24} uid={resource.resourceId} />
                                                            ) : (
                                                                <GlassFileIcon height={24} width={24} uid={resource.resourceId} />
                                                            )}
                                                        </div>
                                                        <span className="text-white/80 group-hover:text-white! font-medium">{resource.resourceName}</span>
                                                    </div>
                                                </td>
                                                <td className="py-4 px-4">
                                                    <Badge
                                                        className={`capitalize font-medium ${resource.resourceType === 'folder' ?
                                                            'bg-[#ff7619]/20! text-[#FF7619]! border-[#ff7619]/30!' :
                                                            'bg-[#3b82f6]/20! text-[#3b82f6]! border-[#3b82f6]/30!'}`}
                                                    >
                                                        {captializeFirstLetter(resource.resourceType)}
                                                    </Badge>
                                                </td>
                                                <td className="py-4 px-4">
                                                    <div className="flex items-center gap-2 text-gray-400">
                                                        <Users className="w-4 h-4" />
                                                        <span className="text-white font-medium">{resource.totalPermissions}</span>
                                                    </div>
                                                </td>
                                                <td className="py-4 px-4">
                                                    <div className="flex items-center gap-2">
                                                        <p className="text-sm text-gray-400">{formatUserNameToYou(resource.updatedBy.name, user?.firstName + " " + user?.lastName)}</p>
                                                    </div>
                                                </td>
                                                <td className="py-4 px-4">
                                                    <div className="flex items-center gap-2">
                                                        <Tooltip>
                                                            <TooltipTrigger asChild>
                                                                <p className="text-sm text-gray-400">{formatTimestamp(resource.updatedAt)}</p>
                                                            </TooltipTrigger>
                                                            <TooltipContent className="bg-[#1a1a2e] border-white/10 text-white">
                                                                {formatDateTime(resource.updatedAt)}
                                                            </TooltipContent>
                                                        </Tooltip>
                                                    </div>
                                                </td>
                                                <td className="py-4 px-4">
                                                    <div className="flex items-center gap-2">
                                                        <CustomButtonWithTooltip 
                                                            buttonStyle="w-8 h-8 group-hover:bg-white/20 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white cursor-pointer"
                                                            tooltip="View Metadata"
                                                            icon={<Eye className="w-4 h-4" />}
                                                            onClick={() => setShowMetadataModal({
                                                                isOpen: true,
                                                                resource: resource
                                                            })}
                                                        />
                                                        <CustomButtonWithTooltip
                                                            buttonStyle="w-8 h-8 group-hover:bg-white/20 rounded-lg hover:bg-red-500/20 text-gray-400 hover:text-red-400 cursor-pointer"
                                                            tooltip="Revoke all Permissions"
                                                            icon={<Trash2 className="w-4 h-4" />}
                                                            onClick={() => setShowDeleteModal({
                                                                isOpen: true,
                                                                resourceId: resource.resourceId,
                                                                resourceName: resource.resourceName,
                                                                resourceType: resource.resourceType
                                                            })}
                                                        />
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>

                <div className={`flex ${isMobile ? 'flex-col gap-4 items-center' : 'justify-between items-center'} mt-6`}>
                    <div className={`text-gray-400 ${isMobile ? 'text-xs text-center order-2' : 'text-sm'}`}>
                        Showing {pagination?.currentPage || 1} of {pagination?.totalPages || 1} pages ({pagination?.totalCount || 0} total items)
                    </div>
                    <div className={`flex items-center justify-center ${isMobile ? 'w-full order-1' : 'gap-2'} gap-2`}>
                        <Pagination
                            currentPage={filterState.currentPage}
                            totalPages={pagination?.totalPages || 1}
                            onPageChange={(page) => updateFilter({ currentPage: page })}
                            align={isMobile ? 'center' : 'end'}
                        />
                    </div>
                </div>
            </div>


            {/* Popup Modals */}
            <AccessDeleteModal
                isOpen={showDeleteModal.isOpen}
                onClose={() => setShowDeleteModal({
                    isOpen: false,
                    resourceId: null,
                    resourceName: null,
                    resourceType: null
                })}
                onConfirm={handleDeleteResourcePermissions}
                title='Revoke All Permissions for this Resource'
                description={
                    showDeleteModal.resourceName
                        ? <>Are you sure you want to remove all the permissions for <span className='font-mono font-semibold inline text-white/90'>{showDeleteModal.resourceName}</span>? This action cannot be undone.</>
                        : ''
                }
                confirmButtonText="Confirm"
                loading={loading}
            />

            <ResourceMetadataModal
                showMetadataModal={showMetadataModal}
                setShowMetadataModal={setShowMetadataModal}
            />
        </div>
    );
}
