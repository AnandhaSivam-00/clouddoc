import React, { 
    useState, 
    useEffect, 
    useCallback, 
    useTransition 
} from 'react';
import { useDispatch } from 'react-redux';
import { Search } from 'lucide-react';

import { Input } from '../../../../../components/ui/input';
import { toast } from '../../../../../components/ui/sonner';
import { useIsMobile } from '../../../../../components/ui/use-mobile';

import CustomCheckbox from '../../../../../components/CustomCheckbox';
import CustomLoadingSpinner from '../../../../../components/CustomLoadingSpinner';
import NoDataFound from '../../../../../components/NoDataFound';

import { useAppSelector } from '../../../../../hooks/redux-hooks';
import { getUsers } from '../../../../../features/permissions/permissionsApi';
import { 
    permissionError, 
    permissionsFlowPersist,
    setPermissionsFlowPersist, 
    userList 
} from '../../../../../features/permissions/permissionsSlice';
import { selectedOrg } from '../../../../../features/auth/authSlice';

import { ManageUsersPermissionType } from '../../../../../features/permissions/permissionTypes';
import { FlowStateType } from '../../../types';

import { 
    allUnderscoreToSpace, 
    captializeFirstLetter, 
    getInitials 
} from '../../../../../utils/textFormattor';
import { categoryMap, groups } from '../../../constants';
import { errorPermissionToastStyle } from '../../../../../utils/toastBgColors';

interface Props {
    state: FlowStateType;
    updateState: (updates: Partial<FlowStateType>) => void;
}

const Step2Users: React.FC<Props> = ({ state, updateState }) => {
    const dispatch = useDispatch();
    const isMobile = useIsMobile();
    const { data: users, loading } = useAppSelector(userList);
    const { data: persistedData } = useAppSelector(permissionsFlowPersist);
    const error = useAppSelector(permissionError);
    const selectedOrgId = useAppSelector(selectedOrg);

    const [, startTransition] = useTransition();

    const [activeGroup, setActiveGroup] = useState('Selective');
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');

    // Debounce search term
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchTerm);
        }, 400);

        return () => clearTimeout(timer);
    }, [searchTerm]);

    // Load from persist store on mount
    useEffect(() => {
        if(persistedData.selectedUsers) {
            startTransition(() => {
                updateState({ selectedUsers: persistedData.selectedUsers });
            })
        }
    }, []);

    // Save to persist store whenever selectedUsers chnges
    useEffect(() => {
        if(state.selectedUsers.length > 0) {
            setPermissionsFlowPersist({
                ...persistedData,
                selectedUsers: state.selectedUsers
            })
        }
    }, [state.selectedUsers]);

    // Fetch users when activeGroup or debouncedSearch changes
    useEffect(() => {
        try {
            if(activeGroup === 'Selective') {
                // if(users.length === 0) {
                    dispatch(getUsers({ 
                        search: debouncedSearch || '', limit: 10,
                        ...(selectedOrgId && { orgId: selectedOrgId }) 
                    }) as any);
                // }
            } 
            else {
                // For category cards, use filterBy with category
                const categoryValue = categoryMap[activeGroup];
                if(categoryValue) {
                    dispatch(getUsers({ 
                        filterBy: [categoryValue], limit: 20, 
                        ...(selectedOrgId && { orgId: selectedOrgId }) 
                    }) as any);
                }
            }
        }
        catch(err) {
            toast.error(error?.message, errorPermissionToastStyle);
        }
    }, [activeGroup, debouncedSearch, dispatch, selectedOrgId]);

    const toggleUser = useCallback((user: ManageUsersPermissionType) => {
        const isSelected = state.selectedUsers.some(u => u._id === user._id);
        if(isSelected) {
            const updated = state.selectedUsers.filter(u => u._id !== user._id);
            updateState({ selectedUsers: updated });
        } 
        else {
            updateState({ selectedUsers: [...state.selectedUsers, user] });
        }
    }, [state.selectedUsers, updateState]);

    const handleGroupClick = useCallback((label: string) => {
        startTransition(() => {
            setActiveGroup(label);
            if(label !== 'Selective') {
                setSearchTerm('');
                setDebouncedSearch('');
            }
        })
    }, []);

    return (
        <div className="flex flex-col h-full animate-slide-up min-w-0">
            <h3 className={`${isMobile ? 'text-sm' : 'text-lg'} font-semibold text-foreground mb-3 sm:mb-4`}>
                Who are you granting access to?
            </h3>

            <div className={`grid ${isMobile ? 'grid-cols-2 gap-2' : 'grid-cols-3 gap-3'} mb-6`}>
                {groups.map((g) => (
                    <div
                        key={g.label}
                        onClick={() => handleGroupClick(g.label)}
                        className={`p-3 rounded-xl border cursor-pointer transition-all text-center group flex flex-col items-center justify-center
                            ${activeGroup === g.label
                                ? 'border-[#FF7619]/50 bg-[#FF7619]/10'
                                : 'border-border bg-card hover:border-white/50 bg-white/5'
                            }`}
                    >
                        <div className={`mb-2 ${activeGroup === g.label ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground' }`}>
                            <g.icon className="w-5 h-5" />
                        </div>
                        <span className={`text-sm font-medium ${activeGroup === g.label ? 'text-foreground' : 'text-muted-foreground group-hover:text-foreground' }`}>
                            {g.label}
                        </span>
                    </div>
                ))}
            </div>

            {activeGroup === 'Selective' ? (
                <div className={`${isMobile ? 'flex-1 max-h-[40vh]' : 'max-h-[50vh]'} bg-black/5 rounded-lg sm:rounded-xl p-3 sm:p-4 border border-border flex flex-col animate-fade-in [&::-webkit-scrollbar]:hidden [scrollbar-width:none]`}>
                    <div className="relative mb-3 sm:mb-4">
                        <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                            className="ps-10! text-sm h-10 bg-background text-white/90"
                            placeholder="Search by name or email..."
                            type="text"
                            value={searchTerm}
                            onChange={(e) => startTransition(() => setSearchTerm(e.target.value))}
                        />
                    </div>

                    <h4 className="text-xs font-semibold text-muted-foreground uppercase mb-2 sm:mb-3 tracking-wider">
                        Search Results
                    </h4>

                    <CustomLoadingSpinner
                        isTable={false}
                        loading={loading}
                        gridStyle='gap-y-4'
                        skHeight="h-15"
                    />

                    <NoDataFound
                        isTable={false}
                        dataLength={users.length}
                        loading={loading}
                        customText="No users found. Try a different search term."
                    />

                    <div className="space-y-2 sm:space-y-3 overflow-y-auto pr-1 [&::-webkit-scrollbar]:hidden [scrollbar-width:none] flex-1">
                        {!loading && users.map((user) => {
                            const isSelected = state.selectedUsers.some(u => u._id === user._id);
                            return (
                                <div
                                    key={user._id}
                                    onClick={() => toggleUser(user)}
                                    className={`bg-white/5 rounded-lg p-2 sm:p-3 border border-white/5 transition-all cursor-pointer hover:border-white/50 group duration-300 ${
                                        isSelected ? 'bg-card border-primary/50' : 'bg-card border-border'
                                    }`}
                                >
                                    <div className="flex items-center gap-2 sm:gap-3">
                                        <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br from-orange-500 to-purple-500 flex items-center justify-center shadow-lg shadow-slate-600/40 shrink-0">
                                            <span className="text-white font-medium text-xs sm:text-sm">
                                                {getInitials(user.name)}
                                            </span>
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="text-sm font-medium text-foreground group-hover:text-primary transition-colors truncate mb-1">
                                                {user.name}
                                            </div>
                                            {/* <div className="text-xs text-muted-foreground truncate mb-1">
                                                {user.email}
                                            </div> */}
                                            <div className="text-xs text-muted-foreground flex items-center gap-2">
                                                <span>{captializeFirstLetter(user?.role!)}</span> 
                                                <span>•</span> 
                                                <span>{allUnderscoreToSpace(user.category || 'N/A')}</span>
                                                <span>•</span> 
                                                <span className="truncate">{user.orgName || 'N/A'}</span>
                                            </div>
                                        </div>
                                        <div className="shrink-0">
                                            <CustomCheckbox
                                                isSelected={isSelected}
                                                onChange={() => { }} 
                                            />
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            ) : (
                <div className={`${isMobile ? 'flex-1 min-h-0' : 'max-h-[50vh]'} bg-muted/30 rounded-lg sm:rounded-xl p-3 sm:p-4 border border-border flex flex-col animate-fade-in`}>
                    <h4 className="text-xs font-semibold text-muted-foreground uppercase mb-2 sm:mb-3 tracking-wider">
                        {activeGroup} Users
                    </h4>

                    <CustomLoadingSpinner
                        isTable={false}
                        loading={loading}
                        gridStyle='gap-y-4'
                        skHeight="h-15"
                    />

                    <NoDataFound
                        isTable={false}
                        dataLength={users.length}
                        loading={loading}
                        customText="No users found. Try a different search term."
                    />

                    <div className="space-y-2 sm:space-y-3 overflow-y-auto pr-1 flex-1">
                        {!loading && users.map((user) => {
                            const isSelected = state.selectedUsers.some(u => u._id === user._id);
                            return (
                                <div
                                    key={user._id}
                                    onClick={() => toggleUser(user)}
                                    className={`flex items-center justify-between p-2 sm:p-3 rounded-lg border hover:border-white/50 cursor-pointer group transition-all duration-300 ${
                                        isSelected ? 'bg-card border-primary/50' : 'bg-card border-border'
                                    }`}
                                >
                                    <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
                                        <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br from-orange-500 to-purple-500 flex items-center justify-center shadow-lg shadow-slate-600/40 shrink-0">
                                            <span className="text-white font-medium text-xs sm:text-sm">
                                                {getInitials(user.name)}
                                            </span>
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="text-sm font-medium text-foreground group-hover:text-primary transition-colors truncate">
                                                {user.name}
                                            </div>
                                            <div className="text-xs text-muted-foreground truncate">{captializeFirstLetter(user?.role!)}</div>
                                        </div>
                                    </div>

                                    <CustomCheckbox
                                        isSelected={isSelected}
                                        onChange={() => { }} 
                                    />
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
};

export default Step2Users;