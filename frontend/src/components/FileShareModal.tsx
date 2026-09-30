import { useEffect, useRef, useState } from 'react';
import { X, Search, Users, Building2, Mail, ArrowLeft, Pencil, Eye } from 'lucide-react';
import { cn } from './ui/utils';
import { useAppDispatch, useAppSelector } from '../hooks/redux-hooks';
import { getUsersBasedOnCategory, shareFile } from '../features/super-admin/file_share/file.shareApi';
import { authUser, selectedOrg } from '../features/auth/authSlice';
import { User } from '../features/auth/authTypes';
import { EXTERNAL_CATEGORIES, INTERNAL_CATEGORIES } from '../utils/enums/category.enums';
import { toast } from './ui/sonner';
import { errorToastStyle, successToastStyle } from '../utils/toastBgColors';
import { SharedFileItem } from '../features/sharedwithme/sharedWithMeTypes';
import { SharedFileType } from '../features/super-admin/file_share/file.shareTypes';
import { organisationDetails } from '../features/super-admin/organisation/organisationSlice';
import { getOrganisations } from '../features/super-admin/organisation/organisationApi';
import { DateTimePicker } from './ui/date-time-picker';
import { allUnderscoreToSpace, captializeFirstLetter, getInitials } from '../utils/textFormattor';
import CustomCheckbox from './CustomCheckbox';
import OrgFilter from './OrgFilter';

export interface FileItem {
    _id: string;
    name: string;
    type: 'file' | 'folder';
    size?: string;
    modified: string;
}

interface FileShareModalProps {
    isOpen: boolean;
    onClose: () => void;
    file: FileItem | SharedFileItem;
}

const CATEGORY_MAP = {
    internal: INTERNAL_CATEGORIES,
    external: EXTERNAL_CATEGORIES
};

export function FileShareModal({ isOpen, onClose, file }: Readonly<FileShareModalProps>) {
    const [step, setStep] = useState<'userType' | 'category' | "shareType" | 'users'>('userType');
    const authUserDetails = useAppSelector(authUser)
    const [selectedType, setSelectedType] = useState<'internal' | 'external' | null>(null);
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
    const [usersByCategory, setUsersByCategory] = useState<User[]>([])
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedUsers, setSelectedUsers] = useState<User[]>([]);
    const [fileShareType, setFileShareType] = useState<"VIEW" | "EDIT" | null>("VIEW")
    const [expireAt, setExpireAt] = useState<Date | null>()
    const dispatch = useAppDispatch()
    const seletectdOrgId = useAppSelector(selectedOrg)
    const organisations = useAppSelector(organisationDetails)
    const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    // ✅ ALL hooks before any conditional return
    useEffect(() => {
        if (selectedCategory) {
            handleCategorySelect(selectedCategory, true);
        }
    }, [seletectdOrgId]);

    useEffect(() => {
        return () => {
            if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
        };
    }, []);

    // ✅ Now safe to conditionally render
    if (!isOpen) return null;

    const resetModal = () => {
        setStep('userType');
        setSelectedType(null);
        setSelectedCategory(null);
        setSearchTerm('');
        setSelectedUsers([]);
    };

    const handleClose = () => {
        resetModal();
        onClose();
    };

    const handleTypeSelect = (type: 'internal' | 'external') => {
        setSelectedType(type);
        setStep('category');
    };

    const handleSearch = (value: string) => {
        setSearchTerm(value);

        if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);

        searchDebounceRef.current = setTimeout(async () => {
            if (!selectedCategory) return;
            const users = await dispatch(getUsersBasedOnCategory({
                category: selectedCategory,
                orgId: seletectdOrgId,
                search: value
            }));
            if (getUsersBasedOnCategory.fulfilled.match(users)) {
                setUsersByCategory(users.payload.data.users.filter(u => u._id !== authUserDetails?._id));
            }
        }, 400);
    };

    const handleCategorySelect = async (categoryId: string, fromUseEffect?: boolean) => {
        setSelectedCategory(categoryId);

        const users = await dispatch(getUsersBasedOnCategory({ 
            category: categoryId, 
            orgId: seletectdOrgId 
        }));
        await dispatch(getOrganisations());

        if (getUsersBasedOnCategory.fulfilled.match(users)) {
            setUsersByCategory(users.payload.data.users.filter(user => user._id !== authUserDetails?._id));
        }

        if (getUsersBasedOnCategory.rejected.match(users)) {
            alert("failed to fetch");
        }

        if (!fromUseEffect) setStep('shareType');
    };

    const handleShareType = (type: "VIEW" | "EDIT") => {
        setFileShareType(type);
    };

    const handleUserToggle = (user: User) => {
        setSelectedUsers(prev =>
            prev.some(u => u._id === user._id)
                ? prev.filter(u => u._id !== user._id)
                : [...prev, user]
        );
    };

    const handleShare = async () => {
        const users = selectedUsers.map(u => ({
            _id: u._id!,
            email: u.email,
            permission: fileShareType!,
            expiresAt: expireAt!,
            name: u.title + " " + u.firstName + " " + u.lastName,
            orgId: authUserDetails?.role === "super-admin" 
                ? authUserDetails?.currentOrgId! 
                : authUserDetails?.orgId!
        }));

        const data: SharedFileType = { file, users };

        const res = await dispatch(shareFile(data));

        if (shareFile.fulfilled.match(res)) {
            toast.success("Shared", successToastStyle);
        }
        if (shareFile.rejected.match(res)) {
            toast.error("Failed", errorToastStyle);
        }

        handleClose();
        setExpireAt(null);
    };

    const handleBack = () => {
        if (step === 'users') {
            setStep('shareType');
            setExpireAt(null);
            setFileShareType(null);
        } else if (step === "shareType") {
            setStep("category");
            setExpireAt(null);
            setSelectedCategory(null);
        } else if (step === 'category') {
            setStep('userType');
            setSelectedType(null);
        }
    };

    const filteredUsers = usersByCategory;

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
            <div className="bg-[#1a1a2e] border border-white/10 rounded-2xl p-6 w-full max-w-2xl mx-4 shadow-2xl">
                {/* Header */}
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center space-x-4">
                        {step !== 'userType' && (
                            <button
                                onClick={handleBack}
                                className="p-2 hover:bg-white/10 rounded-lg transition-colors mr-2"
                            >
                                <ArrowLeft className="w-5 h-5 text-gray-400" />
                            </button>
                        )}
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center shadow-lg">
                            <Users className="w-6 h-6 text-white" />
                        </div>
                        <div className='ml-4'>
                            <h2 className="text-xl font-semibold text-white">Share File</h2>
                            <p className="text-sm text-gray-400">Here you can share with any organisation people</p>
                        </div>
                    </div>
                    <button onClick={handleClose} className="p-2 hover:bg-white/10 rounded-lg transition-colors">
                        <X className="w-5 h-5 text-gray-400" />
                    </button>
                </div>

                {/* File Info */}
                <div className="bg-white/5 rounded-xl p-4 mb-6">
                    <div className="flex items-center space-x-4">
                        <div className="w-10 h-10 rounded-lg bg-emerald-500/20 flex items-center justify-center">
                            <Mail className="w-5 h-5 text-blue-400" />
                        </div>
                        <div className='ml-4'>
                            <p className="text-white font-medium">{file.name}</p>
                            <p className="text-sm text-gray-400">Ready to share</p>
                        </div>
                    </div>
                </div>

                {/* Step 1: Select Type */}
                {step === 'userType' && (
                    <div className="space-y-4">
                        <h3 className="text-lg font-medium text-white mb-4">Select User Type</h3>
                        <div className="grid grid-cols-2 gap-4">
                            <button
                                onClick={() => handleTypeSelect('internal')}
                                className="p-6 bg-gradient-to-br from-blue-500/10 to-cyan-500/10 border border-blue-500/20 rounded-xl hover:from-blue-500/20 hover:to-cyan-500/20 hover:border-blue-400/30 transition-all duration-200 text-left group"
                            >
                                <div className="flex items-center space-x-4">
                                    <div className="w-12 h-12 rounded-3xl bg-emerald-500/20 flex items-center justify-center group-hover:bg-emerald-500/30 transition-colors">
                                        <Building2 className="w-6 h-6 text-blue-400" />
                                    </div>
                                    <div className='ml-4'>
                                        <h4 className="text-white font-semibold">INTERNAL</h4>
                                        <p className="text-sm text-gray-400 mt-1">Company users</p>
                                    </div>
                                </div>
                            </button>

                            <button
                                onClick={() => handleTypeSelect('external')}
                                className="p-6 bg-gradient-to-br from-purple-500/10 to-cyan-500/10 border border-purple-500/20 rounded-xl hover:from-purple-500/20 hover:to-cyan-500/20 hover:border-purple-400/30 transition-all duration-200 text-left group"
                            >
                                <div className="flex items-center space-x-4">
                                    <div className="w-12 h-12 rounded-3xl bg-purple-500/20 flex items-center justify-center group-hover:bg-purple-500/30 transition-colors">
                                        <Users className="w-6 h-6 text-purple-400" />
                                    </div>
                                    <div className='ml-4'>
                                        <h4 className="text-white font-semibold">EXTERNAL</h4>
                                        <p className="text-sm text-gray-400 mt-1">Outside organization</p>
                                    </div>
                                </div>
                            </button>
                        </div>
                    </div>
                )}

                {/* Step 2: Select Category */}
                {step === 'category' && selectedType && (
                    <div className="space-y-4">
                        <h3 className="text-lg font-medium text-white mb-4">
                            Select Category ({selectedType === 'internal' ? 'Internal' : 'External'})
                        </h3>
                        <div className="grid grid-cols-2 gap-2">
                            {CATEGORY_MAP[selectedType].map((category) => (
                                <button
                                    key={category}
                                    onClick={() => handleCategorySelect(category)}
                                    className="p-3 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 hover:border-white/20 transition-all duration-200 text-left"
                                >
                                    <h4 className="text-white font-medium">{category}</h4>
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {/* Step shareType */}
                {step === "shareType" && (
                    <div className="space-y-6">
                        <h3 className="text-lg font-medium text-white">Select Access Mode</h3>
                        <div className="grid grid-cols-2 gap-4">
                            <button
                                onClick={() => handleShareType("VIEW")}
                                className={cn(
                                    "relative p-6 rounded-xl text-left cursor-pointer",
                                    "transition-all duration-200 ease-out",
                                    "bg-gradient-to-br from-blue-500/10 to-cyan-500/10",
                                    "border border-blue-500/20",
                                    "hover:scale-105 hover:border-blue-400/60",
                                    "hover:shadow-[0_10px_30px_-10px_rgba(59,130,246,0.6)]",
                                    fileShareType === "VIEW" && [
                                        "scale-105",
                                        "border-blue-400",
                                        "ring-2 ring-blue-400/70",
                                        "bg-emerald-500/20"
                                    ]
                                )}
                            >
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 rounded-3xl bg-emerald-500/30 flex items-center justify-center">
                                        <Eye className="w-6 h-6 text-blue-400" />
                                    </div>
                                    <div>
                                        <h4 className="text-white font-semibold">VIEW</h4>
                                        <p className="text-sm text-gray-400">Read-only access</p>
                                    </div>
                                </div>
                            </button>

                            <button
                                onClick={() => handleShareType("EDIT")}
                                className={cn(
                                    "relative p-6 rounded-xl text-left cursor-pointer",
                                    "transition-all duration-200 ease-out",
                                    "bg-gradient-to-br from-orange-500/10 to-amber-500/10",
                                    "border border-orange-500/20",
                                    "hover:scale-105 hover:border-orange-400/60",
                                    "hover:shadow-[0_10px_30px_-10px_rgba(251,146,60,0.6)]",
                                    fileShareType === "EDIT" && [
                                        "scale-105",
                                        "border-orange-400",
                                        "ring-2 ring-orange-400/70",
                                        "bg-orange-500/20"
                                    ]
                                )}
                            >
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 rounded-3xl bg-orange-500/30 flex items-center justify-center">
                                        <Pencil className="w-6 h-6 text-orange-400" />
                                    </div>
                                    <div>
                                        <h4 className="text-white font-semibold">EDIT</h4>
                                        <p className="text-sm text-gray-400">Modify & manage content</p>
                                    </div>
                                </div>
                            </button>
                        </div>

                        <div className='text-white'>
                            <h5 className='mb-3'>Expire At</h5>
                            <div className='flex flex-row justify-between items-center gap-5'>
                                <DateTimePicker
                                    value={expireAt ? new Date(expireAt) : undefined}
                                    onChange={(date) => setExpireAt(date)}
                                    className="w-auto bg-background text-white/90 cursor-pointer"
                                />
                                {expireAt && (
                                    <button
                                        onClick={() => setStep("users")}
                                        className={cn(
                                            "relative p-3 rounded-xl text-right cursor-pointer ml-2",
                                            "transition-all duration-200 ease-out",
                                            "bg-gradient-to-br from-orange-500/10 to-amber-500/10",
                                            "border border-orange-500/20",
                                            "hover:scale-105 hover:border-orange-400/60",
                                            "hover:shadow-[0_10px_30px_-10px_rgba(251,146,60,0.6)]",
                                        )}
                                    >
                                        Next
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* Step 3: Search and Select Users */}
                {step === 'users' && selectedType && selectedCategory && (
                    <div className="space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="text-lg font-medium text-white">Select Users</h3>
                            <span className="text-sm text-gray-400">
                                {fileShareType && (
                                    <h6 className="text-xs font-small text-white">{fileShareType}</h6>
                                )}
                                {expireAt && (
                                    <h6 className="text-xs font-small text-white">{new Date(expireAt).toDateString()}</h6>
                                )}
                                {selectedUsers.length} selected
                            </span>
                        </div>

                        {/* Search */}
                        <div className="flex gap-1 items-center">
                            <div className='relative flex-1'>
                                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                                <input
                                    type="text"
                                    placeholder="Search by email or name..."
                                    value={searchTerm}
                                    onChange={(e) => handleSearch(e.target.value)}
                                    className="w-full pr-4 py-2 bg-white/5 border border-white/10 rounded-xl text-white placeholder:text-gray-500 focus:border-blue-500/50 focus:outline-none transition-colors"
                                    style={{ paddingLeft: "2.5rem" }}
                                />
                            </div>
                            <div className='mt-2'>
                                <OrgFilter />
                            </div>
                        </div>

                        {/* Users List */}
                        <div
                            className="space-y-2 w-full"
                            style={{ maxHeight: "300px", overflow: "scroll", scrollbarWidth: "none" }}
                        >
                            {filteredUsers.map((user) => (
                                <div
                                    key={user._id}
                                    onClick={() => handleUserToggle(user)}
                                    className={`bg-white/5 rounded-lg p-2 sm:p-3 border border-white/5 transition-all cursor-pointer hover:border-white/50 group duration-300
                                        ${selectedUsers.some(u => u._id === user._id) ? 'bg-card border-primary/50' : 'bg-card border-border'}`}
                                >
                                    <div className="flex items-center gap-2 sm:gap-3">
                                        <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br from-orange-500 to-purple-500 flex items-center justify-center shadow-lg shadow-slate-600/40 shrink-0">
                                            <span className="text-white font-medium text-xs sm:text-sm">
                                                {getInitials(user.firstName + " " + user.lastName)}
                                            </span>
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="text-sm font-medium text-foreground group-hover:text-primary transition-colors truncate mb-1">
                                                {user.firstName + " " + user.lastName}
                                            </div>
                                            <div className="text-xs text-muted-foreground flex items-center gap-2">
                                                <span>{captializeFirstLetter(user?.role!)}</span>
                                                <span>•</span>
                                                <span>{allUnderscoreToSpace(user.category || 'N/A')}</span>
                                                <span>•</span>
                                                <span className="truncate">
                                                    {organisations.find(org => org._id === user.orgId)?.name || 'N/A'}
                                                </span>
                                            </div>
                                        </div>
                                        <div className="shrink-0">
                                            <CustomCheckbox
                                                isSelected={selectedUsers.some(u => u._id === user._id)}
                                                onChange={() => { }}
                                            />
                                        </div>
                                    </div>
                                </div>
                            ))}

                            {filteredUsers.length === 0 && (
                                <div className="text-center py-8">
                                    <p className="text-gray-400">No users found</p>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Footer */}
                <div className="flex items-center justify-end space-x-3 mt-6 pt-6 border-t border-white/10">
                    <button
                        onClick={handleClose}
                        className="px-6 py-2 text-gray-400 hover:text-white transition-colors"
                    >
                        Cancel
                    </button>
                    {step === 'users' && (
                        <button
                            onClick={handleShare}
                            disabled={selectedUsers.length === 0}
                            className="px-6 py-2 bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-xl hover:from-orange-600 hover:to-orange-700 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                        >
                            Share ({selectedUsers.length})
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}