import { 
    useState, 
    useOptimistic,
    useTransition, 
    Activity,
    useCallback,
    useEffect
} from 'react';
import { useParams, useNavigate, useOutletContext } from 'react-router-dom';

import { 
    Edit2, 
    Trash2, 
    Eye, 
    Search, 
    ListFilter, 
    Calendar, 
    CheckCircle, 
    ShieldUser, 
    Loader, 
    User 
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
import { Skeleton } from '../../../components/ui/skeleton';
import { MultiSelect } from '../../../components/ui/multi-select';
import { toast } from '../../../components/ui/sonner';
import { Pagination } from '../../../components/ui/pagination';
import { useIsMobile } from '../../../components/ui/use-mobile';

import CustomPermissionErrorBlock from '../../../components/CustomPermissionErrorBlock';
import CustomButtonWithTooltip from '../../../components/CustomButtonWithTooltip';
import { GlassFileIcon, GlassFolderIcon } from '../../../assets/Icons/Icons';

import { useAppSelector, useAppDispatch } from '../../../hooks/redux-hooks';

import { getResourcePermissions, deletePermission } from '../../../features/permissions/permissionsApi';
import { permissionError, permissionMessage, permissionsList } from '../../../features/permissions/permissionsSlice';
import { authUser, selectedOrg } from '../../../features/auth/authSlice';

import { AccessDeleteModal } from '../modals/AccessDeleteModal';
import { PermissionDetailsModal } from '../modals/PermissionDetailsModal';

import { DeletePermissionModalType, OutletContextType, PermissionDetailsModalType } from '../types';
import { allUnderscoreToSpace, captializeFirstLetter, formatUserNameToYou } from '../../../utils/textFormattor';
import { actionOptions } from '../../../utils/actions.labels';
import { formatDateTime } from '../../../utils/datetimeFormattor';
import { errorPermissionToastStyle, successPermissionToastStyle } from '../../../utils/toastBgColors';
import { useAccessFilters } from '../hooks/useAccessFilters';



export function ResourcePermissionsDetails() {
    const dispatch = useAppDispatch();
    const { data, loading, pagination, metadata } = useAppSelector(permissionsList);
    const error = useAppSelector(permissionError);
    const message = useAppSelector(permissionMessage);
    const currentUser = useAppSelector(authUser);
    const selectedOrgId = useAppSelector(selectedOrg);
    const isMobile = useIsMobile();
    
    const { resourceId } = useParams<{ resourceId: string }>();
    const navigate = useNavigate();

    const [isPending, startTransition] = useTransition();
    const [optimisticPermissions, removeOptimisticPermission] = useOptimistic(
        data,
        (state, permissionId: string) => state.filter(p => p._id !== permissionId)
    )

    const { setSelectedResourceData } = useOutletContext<OutletContextType>();

    const [showDeleteModal, setShowDeleteModal] = useState<DeletePermissionModalType>({
        isOpen: false,
        permissionId: null,
        userName: null
    });

    const [showDetailsModal, setShowDetailsModal] = useState<PermissionDetailsModalType>({
        isOpen: false,
        permission: null
    });

    const initialFilterState = {
        searchTerm: '',
        sortKey: '-grantedAt',
        currentPage: 1,
        itemsPerPage: 10,
        role: 'all',
        filterBy: [] as string[],
        actions: [] as string[],
        currentOrg: selectedOrgId
    };

    const handleFetch = useCallback((state: any) => {
        if(resourceId) {
            const params: any = {
                resourceId,
                page: state.currentPage,
                limit: state.itemsPerPage,
                sortKey: state.sortKey,
                search: state.searchTerm || undefined,
                ...(state.currentOrg && { orgId: state.currentOrg })
            };

            if(state.role && state.role !== 'all') {
                params.role = state.role;
            }

            if(state.filterBy.length > 0) {
                params.filterBy = state.filterBy;
            }

            if(state.actions.length > 0) {
                params.actions = state.actions;
            }

            dispatch(getResourcePermissions(params));
        }
    }, [resourceId, dispatch, metadata]);

    useEffect(() => {
        if(metadata.resourceId) {
            setSelectedResourceData({
                resourceId: metadata.resourceId,
                resourceName: metadata.resourceName as string,
                resourceType: metadata.resourceType as 'folder' | 'file',
                org: metadata.org,
                createdBy: metadata.createdBy
            });
        }
    }, [metadata, setSelectedResourceData])

    const { filterState, updateFilter } = useAccessFilters({
        initialState: initialFilterState,
        onFetch: handleFetch,
        orgId: selectedOrgId,
        urlSync: {
            keyMap: {
                searchTerm: 'search',
                sortKey: 'sortKey',
                role: 'role',
                currentPage: 'page',
                itemsPerPage:'limit',
                currentOrg: 'orgId',
                filterBy: 'filterBy',
                actions: 'actions',
            },
            defaults: {
                searchTerm: '', 
                sortKey: '-grantedAt', 
                role: 'all',
                currentPage: 1, 
                itemsPerPage: 10,
                filterBy: [],
                actions: []
            },
            arrayKeys: ['filterBy', 'actions'],
        }
    });

    const sortOptions = [
        { value: '-grantedAt', label: 'Newest Grant First' },
        { value: 'grantedAt', label: 'Oldest Grant First' },
        { value: '-updatedAt', label: 'Recently Updated' },
        { value: 'updatedAt', label: 'Updated Last' },
        { value: 'userName', label: 'User Name (A-Z)' },
        { value: '-userName', label: 'User Name (Z-A)' },
        { value: 'granterName', label: 'Granter Name (A-Z)' },
        { value: '-granterName', label: 'Granter Name (Z-A)' }
    ];

    const roleOptions = [
        { value: 'all', label: 'All Roles' },
        { value: 'admin', label: 'Admin' },
        { value: 'user', label: 'User' }
    ];

    const filterByOptions = [
        { value: 'permanent', label: 'Permanent' },
        { value: 'expiring', label: 'Expiring' },
        { value: 'expired', label: 'Expired' },
        { value: 'overrided', label: 'Overrided' },
        { value: 'non overrided', label: 'Non Overrided' },
        { value: 'edited', label: 'Edited' },
        { value: 'non edited', label: 'Non Edited' }
    ];

    const handleDeletePermission = async () => {
        if(!showDeleteModal.permissionId) return;

        try {
            removeOptimisticPermission(showDeleteModal.permissionId);
            const result = await dispatch(deletePermission({ permissionId: showDeleteModal.permissionId })).unwrap();
            toast.success(result.message, successPermissionToastStyle);
            setShowDeleteModal({
                isOpen: false,
                permissionId: null,
                userName: null
            });
        }
        catch(error: any) {
            toast.error(error?.message, errorPermissionToastStyle);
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
        <div className={`flex flex-col gap-y-7 ${isMobile ? 'w-full min-w-0 overflow-hidden' : ''}`}>
            <div className="flex justify-between items-center gap-4 bg-[#1a1a2e]/60 backdrop-blur-xl rounded-2xl px-4 py-3 border border-white/10">
                <div className="flex items-center gap-3 sm:gap-4">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-gradient-to-br from-orange-500/20 to-orange-600/20 flex items-center justify-center shrink-0">
                        {loading ? (<Skeleton className="w-6 h-6" />) : (metadata.resourceType === 'folder' ? (
                            <GlassFolderIcon height={isMobile ? 20 : 24} width={isMobile ? 20 : 24} uid={metadata.resourceId}/>
                        ) : (
                            <GlassFileIcon height={isMobile ? 20 : 24} width={isMobile ? 20 : 24} uid={metadata.resourceId}/>
                        ))}
                    </div>
                    <div className="min-w-0 flex-1">
                        <h1 className={`font-semibold text-white mb-1 truncate text-wrap ${isMobile ? 'text-lg' : 'text-2xl'}`}>
                            {loading ? (<Skeleton className='w-full h-6'/>) : metadata.resourceName}
                        </h1>
                        <p className={`text-gray-400 ${isMobile ? 'text-xs' : 'text-sm'}`}>
                            Resource Type: <span className="text-white">{loading ? (<Skeleton className='w-10 h-6 inline-block'/>) : metadata.resourceType}</span>
                        </p>
                    </div>
                </div>
                <div className={`w-auto flex flex-col justify-center ${isMobile ? 'items-start' : 'items-center'} gap-2`}>
                    <p className={`text-white ${isMobile ? 'text-2xl' : 'text-4xl'}`}>{loading ? (<Skeleton className='w-10 h-10'/>) : metadata.totalPermissionsCount}</p>
                    <h3 className={`text-gray-400 font-light ${isMobile ? 'text-xs' : ''}`}>Total Permissions</h3>
                </div>
            </div>

            {/* Search and Filters */}
            <div className="flex flex-col gap-4">
                <div className={`flex flex-col lg:flex-row! ${isMobile ? 'gap-3' : 'gap-4'} mb-2 justify-start items-center`}>
                    <div className={`relative w-full ${isMobile ? '' : 'flex-1 sm:min-w-[250px] md:w-full lg:w-[60%]'}`}>
                        <Search className={`absolute left-3 top-1/2 -translate-y-1/2 ${isMobile ? 'w-4 h-4' : 'w-5 h-5'} text-gray-500`} />
                        <Input
                            value={filterState.searchTerm}
                            onChange={(e) => updateFilter({ searchTerm: e.target.value, currentPage: 1 })}
                            placeholder="Search permissions..."
                            disabled={loading || !!error || optimisticPermissions.length === 0}
                            className={`w-full pl-11 bg-[#1a1a2e]/60 border-white/10 text-white placeholder:text-gray-500 rounded-xl ${isMobile ? 'h-10 text-sm' : 'h-12'}`}
                        />
                    </div>

                    <div className="w-full lg:w-auto! inline-flex flex-row! flex-wrap gap-3 justify-start! items-start!">
                        <MultiSelect
                            options={filterByOptions}
                            selected={filterState.filterBy}
                            onSelectionChange={(selected) => updateFilter({ filterBy: selected, currentPage: 1 })}
                            placeholder="Filter By..."
                            disabled={loading || !!error || optimisticPermissions.length === 0}
                            triggerClassName={`cursor-pointer ${isMobile ? 'w-auto h-10 text-sm' : 'w-[200px] h-12'} bg-[#1a1a2e]/60 border-white/10 text-white rounded-xl hover:bg-[#1a1a2e]/80 `}
                            className="bg-[#1a1a2e] border-white/10 text-white"
                        />

                        <MultiSelect
                            options={actionOptions}
                            selected={filterState.actions}
                            onSelectionChange={(selected) => updateFilter({ actions: selected, currentPage: 1 })}
                            placeholder="Filter by Actions..."
                            disabled={loading || !!error || optimisticPermissions.length === 0}
                            triggerClassName={`cursor-pointer ${isMobile ? 'w-auto h-10 text-sm' : 'w-[220px] h-12'} bg-[#1a1a2e]/60 border-white/10 text-white rounded-xl hover:bg-[#1a1a2e]/80`}
                            className="bg-[#1a1a2e] border-white/10 text-white light-scrollbar"
                        />
                    </div>
                </div>

                <div className={`flex flex-row ${isMobile ? 'gap-3' : 'gap-4 items-center'}`}>
                    <Select 
                        value={filterState.sortKey} 
                        onValueChange={(value: string) => updateFilter({ sortKey: value, currentPage: 1 })}
                        disabled={loading || error || optimisticPermissions.length === 0}
                    >
                        <SelectTrigger className={`w-auto ${isMobile ? 'h-10 text-sm' : 'h-12'} bg-[#1a1a2e]/60 border-white/10 text-white rounded-xl`}>
                            <ListFilter className={`${isMobile ? 'w-3 h-3' : 'w-4 h-4'}`} />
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
                    <Select
                        value={filterState.role}
                        onValueChange={(value: string) => updateFilter({ role: value, currentPage: 1 })}
                        disabled={loading || error || optimisticPermissions.length === 0}
                    >
                        <SelectTrigger className={`w-auto ${isMobile ? 'h-10 text-sm' : 'h-12'} bg-[#1a1a2e]/60 border-white/10 text-white rounded-xl`}>
                            <User className={`${isMobile ? 'w-3 h-3' : 'w-4 h-4'}`} />
                            <SelectValue placeholder="Filter by Role" />
                        </SelectTrigger>
                        <SelectContent className="bg-[#1a1a2e] border-white/10 text-white">
                            {roleOptions.map((option) => (
                                <SelectItem value={option.value} key={option.value}>
                                    {option.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            </div>

            {/* List of Permissions */}
            <div>
                <div className={`flex justify-between items-center mb-4`}>
                    <h2 className={`font-semibold text-white/70 ${isMobile ? 'text-lg' : 'text-2xl'}`}>Granted Permissions</h2>
                    <div className={`flex items-center gap-2 ${isMobile ? 'text-xs' : 'text-sm'}`}>
                        <span className="text-gray-400 text-right">Items per page</span>
                        <Select value={filterState.itemsPerPage.toString()} onValueChange={(value: string) => updateFilter({ itemsPerPage: Number(value) })}>
                            <SelectTrigger className={`bg-[#1a1a2e]/60 border-white/10 text-white rounded-lg ${isMobile ? 'h-8 text-xs w-16' : 'h-8 w-auto'}`}>
                                <SelectValue placeholder="3" />
                            </SelectTrigger>
                            <SelectContent className="bg-[#1a1a2e] border-white/10 text-white">
                                <SelectItem value="3">3</SelectItem>
                                <SelectItem value="5">5</SelectItem>
                                <SelectItem value="7">7</SelectItem>
                                <SelectItem value="10">10</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>
                <div className="relative group">
                    <div className="space-y-6 transition-all duration-500 min-h-[38vh] flex flex-col justify-center">
                        {(loading || isPending) ? (
                            <div className="flex flex-col justify-center items-center">
                                <Loader className="w-6 h-6 animate-spin text-[#FF7619]" />
                                <span className='text-white/80 mt-1'>Hold on... We crunching your secret data...</span>
                            </div>
                        ) : optimisticPermissions.length === 0 ? (
                            <div className='mt-5 flex flex-col justify-center items-center gap-3'>
                                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-gray-500/20 to-gray-600/20 flex items-center justify-center mx-auto mb-4">
                                    <Search className="w-8 h-8 text-gray-400" />
                                </div>
                                <div className="text-center text-gray-400">{message}</div>
                            </div>
                        ) : (
                            <>
                                {optimisticPermissions.map((user) => (
                                    <div key={user._id} className={`w-full bg-gradient-to-r from-gray-800/40 to-gray-700/30 border border-white/10 rounded-2xl p-4 sm:p-6 ${isMobile ? 'max-w-full overflow-hidden' : ''}`}>
                                        {/* User Header */}
                                        <div className={`flex ${isMobile ? 'flex-col gap-3' : 'items-center justify-between'} mb-4`}>
                                            <div className={`flex items-center gap-3 sm:gap-4 min-w-0 flex-1`}>
                                                <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-gradient-to-br from-blue-500/20 to-purple-500/20 flex items-center justify-center shrink-0`}>
                                                    <ShieldUser className={`${isMobile ? 'w-5 h-5' : 'w-7 h-7'} text-blue-400`} strokeWidth={1.5} />
                                                </div>
                                                <div className="min-w-0 flex-1">
                                                    <h3 className={`text-white font-semibold truncate ${isMobile ? 'text-sm' : 'text-lg'}`}>{formatUserNameToYou(user?.userId.name, currentUser?.firstName + " " + currentUser?.lastName)}</h3>
                                                    <div className={`flex flex-col sm:flex-row sm:items-center sm:gap-2 text-gray-400 ${isMobile ? 'text-xs gap-1' : 'text-sm'} min-w-0`}>
                                                        <p className="truncate">{user?.userId.email}</p>
                                                        <span className="sm:inline">•</span>
                                                        <p className="truncate">{user?.userId.orgName}</p>
                                                    </div>
                                                </div>
                                            </div>
                                            <Activity mode={isMobile ? 'hidden' : 'visible'}>
                                                <Badge
                                                    className={`font-medium shrink-0 ${isMobile ? 'text-xs' : ''} ${user?.userId.role === 'admin' ?
                                                        'bg-[#ff7619]/20! text-[#FF7619]! border-[#ff7619]/30!' :
                                                        'bg-[#3b82f6]/20! text-[#3b82f6]! border-[#3b82f6]/30!'}`}
                                                >
                                                    {captializeFirstLetter(user?.userId?.role!)}
                                                </Badge>
                                            </Activity>
                                        </div>

                                        {/* Allowed Actions */}
                                        <div className="mb-4">
                                            <h4 className={`text-white/90 font-medium mb-3 ${isMobile ? 'text-sm' : ''}`}>List of Capabilities</h4>
                                            <div className={`flex flex-col ${user.actions.some((action: string) => action.startsWith('FOLDER_')) ? 'gap-4' : ''}`}>
                                                <div className='flex flex-col gap-2'>
                                                    {user.actions.some((action: string) => action.startsWith('FOLDER_')) && (
                                                        <>
                                                            <p className={`text-white/70 ${isMobile ? 'text-xs' : 'text-sm'}`}>Folder Actions</p>
                                                            <div className='flex flex-wrap gap-2'>
                                                                {user.actions
                                                                    .filter((permission: string) => permission.startsWith('FOLDER_'))
                                                                    .map((permission: string, index: number) => (
                                                                        <Badge
                                                                            key={index}
                                                                            className={`font-medium ${isMobile ? 'text-xs' : 'text-xs'}`}
                                                                            style={{
                                                                                backgroundColor: 'rgba(34, 197, 94, 0.2)',
                                                                                color: '#4ade80',
                                                                                borderColor: 'rgba(34, 197, 94, 0.3)',
                                                                            }}
                                                                        >
                                                                            {allUnderscoreToSpace(permission)}
                                                                        </Badge>
                                                                    ))}
                                                            </div>
                                                        </>
                                                    )}
                                                </div>
                                                <div className='flex flex-col gap-2'>
                                                    {user.actions.some((action: string) => action.startsWith('FILE_')) && (
                                                        <>
                                                            <p className={`text-white/70 ${isMobile ? 'text-xs' : 'text-sm'}`}>File Actions</p>
                                                            <div className='flex flex-wrap gap-2'>
                                                                {user.actions
                                                                    .filter((permission: string) => permission.startsWith('FILE_'))
                                                                    .map((permission: string, index: number) => (
                                                                        <Badge
                                                                            key={index}
                                                                            className={`font-medium ${isMobile ? 'text-xs' : 'text-xs'}`}
                                                                            style={{
                                                                                backgroundColor: 'rgba(34, 197, 94, 0.2)',
                                                                                color: '#4ade80',
                                                                                borderColor: 'rgba(34, 197, 94, 0.3)',
                                                                            }}
                                                                        >
                                                                            {allUnderscoreToSpace(permission)}
                                                                        </Badge>
                                                                    ))}
                                                            </div>
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Grant Details */}
                                        <div className={`flex ${isMobile ? 'flex-col gap-3' : 'items-center justify-between'} text-sm text-gray-400 pt-4 border-t border-white/10`}>
                                            <div className={`flex ${isMobile ? 'flex-col gap-2' : 'items-center gap-6'}`}>
                                                <div className="flex items-center gap-2">
                                                    <User className={`${isMobile ? 'w-3 h-3' : 'w-4 h-4'} shrink-0`} />
                                                    <span className={`${isMobile ? 'text-xs' : ''}`}>Granted By: <span className="text-white">{formatUserNameToYou(user?.grantedBy.name, currentUser?.firstName + " " + currentUser?.lastName)}</span></span>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <Calendar className={`${isMobile ? 'w-3 h-3' : 'w-4 h-4'} shrink-0`} />
                                                    <span className={`${isMobile ? 'text-xs' : ''}`}>Expires: <span className="text-white">{user?.expireAt ? formatDateTime(user?.expireAt) : 'N/A'}</span></span>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <CheckCircle className={`${isMobile ? 'w-3 h-3' : 'w-4 h-4'} shrink-0`} />
                                                    <span className={`${isMobile ? 'text-xs' : ''}`}>Status: <span className="text-white">{user?.override ? 'Direct Permission' : 'Inherited Permission'}</span></span>
                                                </div>
                                            </div>
                                            <div className={`flex flex-row items-center gap-2 sm:gap-3 ${isMobile ? 'w-full justify-end' : ''}`}>
                                                <Activity mode={isMobile ? 'visible' : 'hidden'}>
                                                    <Badge
                                                        className={`font-medium shrink-0 mr-auto text-xs h-6 ${user?.userId.role === 'admin' ?
                                                            'bg-[#ff7619]/20! text-[#FF7619]! border-[#ff7619]/30!' :
                                                            'bg-[#3b82f6]/20! text-[#3b82f6]! border-[#3b82f6]/30!'}`}
                                                    >
                                                        {captializeFirstLetter(user?.userId?.role!)}
                                                    </Badge>
                                                </Activity>

                                                <CustomButtonWithTooltip 
                                                    buttonStyle={`rounded-lg hover:bg-white/10 text-gray-400 hover:text-white cursor-pointer ${isMobile ? 'w-7 h-7' : 'w-8 h-8'}`}
                                                    tooltip="View Metadata"
                                                    icon={<Eye className={`${isMobile ? 'w-3 h-3' : 'w-4 h-4'}`} />}
                                                    disabled={currentUser?._id === user?.userId._id}
                                                    onClick={() => setShowDetailsModal({
                                                        isOpen: true,
                                                        permission: user
                                                    })}
                                                />

                                                <CustomButtonWithTooltip 
                                                    buttonStyle={`rounded-lg hover:bg-white/10 text-gray-400 hover:text-white cursor-pointer ${isMobile ? 'w-7 h-7' : 'w-8 h-8'}`}
                                                    tooltip="Edit Permission"
                                                    icon={<Edit2 className={`${isMobile ? 'w-3 h-3' : 'w-4 h-4'}`} />}
                                                    disabled={currentUser?._id === user?.userId._id}
                                                    onClick={() => navigate(`/${currentUser?.role}/access/permissions-flow?opt=single&id=${user._id}`, { replace: true } )}
                                                />

                                                <CustomButtonWithTooltip 
                                                    buttonStyle={`rounded-lg hover:bg-red-500/20 text-gray-400 hover:text-red-400 cursor-pointer ${isMobile ? 'w-7 h-7' : 'w-8 h-8'}`}
                                                    tooltip="Revoke Permission"
                                                    disabled={currentUser?._id === user?.userId._id}
                                                    icon={<Trash2 className={`${isMobile ? 'w-3 h-3' : 'w-4 h-4'}`} />}
                                                    onClick={() => setShowDeleteModal({
                                                        isOpen: true,
                                                        permissionId: user._id,
                                                        userName: formatUserNameToYou(user?.userId.name, currentUser?.firstName + " " + currentUser?.lastName)
                                                    })}
                                                />
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </>
                        )}
                    </div>
                </div>

                <div className={`flex ${isMobile ? 'flex-col gap-3' : 'justify-between items-center'} mt-6`}>
                    <div className={`text-gray-400 ${isMobile ? 'text-xs text-center' : 'text-sm'}`}>
                        Showing {pagination?.currentPage || 1} of {pagination?.totalPages || 1} pages ({pagination?.totalCount || 0} total permissions)
                    </div>
                    <div className={`flex items-center gap-2 ${isMobile ? 'w-full justify-center' : ''}`}>
                        <Pagination
                            currentPage={filterState.currentPage}
                            totalPages={pagination?.totalPages || 1}
                            onPageChange={(page) => updateFilter({ currentPage: page })}
                            align={isMobile ? 'center' : 'end'}
                        />
                    </div>
                </div>
            </div>


            <AccessDeleteModal
                isOpen={showDeleteModal.isOpen}
                onClose={() => setShowDeleteModal({
                    isOpen: false,
                    permissionId: null,
                    userName: null
                })}
                onConfirm={handleDeletePermission}
                title="Revoke Permission"
                description={
                    showDeleteModal.userName
                        ? <>Are you sure you want to revoke permissions for <span className='font-mono font-semibold inline text-white/90'>{showDeleteModal.userName}</span>? This action cannot be undone.</>
                        : 'Are you sure you want to revoke this permission? This action cannot be undone.'
                }
                confirmButtonText="Confirm"
                loading={loading}
            />

            <PermissionDetailsModal
                showDetailsModal={showDetailsModal}
                setShowDetailsModal={setShowDetailsModal}
            />
        </div>
    );
}
