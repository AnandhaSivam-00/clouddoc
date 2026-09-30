import React, { useState } from 'react'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../../../components/ui/tooltip';
import { Button } from '../../../components/ui/button';
import { Edit2, SwitchCamera, Trash2 } from 'lucide-react';
import { Organisation } from '../../../features/super-admin/organisation/organisationTypes';
import { useAppDispatch } from '../../../hooks/redux-hooks';
import { switchOrganisation } from '../../../features/super-admin/organisation/organisationApi';
import { toast } from '../../../components/ui/sonner';
import { errorToastStyle, successToastStyle } from '../../../utils/toastBgColors';
import { updateOrgDetails } from '../../../features/auth/authSlice';

export type OrgCardProps = {
    org: Organisation,
    currentOrgId: string,
    setEditTarget: React.Dispatch<React.SetStateAction<Organisation | null>>,
    setOrgName: React.Dispatch<React.SetStateAction<string>>,
    setShowEditModal: React.Dispatch<React.SetStateAction<boolean>>,
    setShowDeleteModal: React.Dispatch<React.SetStateAction<boolean>>,
    setDeleteTarget: React.Dispatch<React.SetStateAction<Organisation | null>>
}

const OrgCard = (props: OrgCardProps) => {
    const { org, currentOrgId, setDeleteTarget, setEditTarget, setOrgName, setShowDeleteModal, setShowEditModal } = props
    const [imgError, setImgError] = useState(false);

    const dispatch = useAppDispatch()

    const handleSwitchOrg = async (_id: string, name: string) => {
        const res = await dispatch(switchOrganisation({ orgId: _id, orgName: name }))
        if (switchOrganisation.fulfilled.match(res)) {
            toast.success("Switched Succssfully", successToastStyle)
            await dispatch(updateOrgDetails({ _id, name }))
        }
        if (switchOrganisation.rejected.match(res)) {
            toast.error(res.payload, errorToastStyle)
        }
    }

    const handleImgError = (e: React.SyntheticEvent<HTMLImageElement>) => {
        const target = e.currentTarget;
        target.onerror = null; // prevent any further triggers
        // Use an inline SVG data URI — never 404s
        target.src = `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='40' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' rx='8' fill='%23334155'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%2394a3b8' font-size='18'%3E%3F%3C/text%3E%3C/svg%3E`;
    };

    const openEditModal = (org: Organisation) => {
        setEditTarget(org);
        setOrgName(org.name);
        setShowEditModal(true);
    };

    const openDeleteModal = (org: Organisation) => {
        setDeleteTarget(org);
        setShowDeleteModal(true);
    };

    return (
        <div
            className={`relative group bg-[#1a1a2e]/60 backdrop-blur-xl rounded-2xl p-6 border cursor-pointer transition-all ${currentOrgId === org._id
                ? 'border-[#FF7619] shadow-lg shadow-[#FF7619]/20'
                : 'border-white/10 hover:border-white/20'
                }`}
        // onClick={() => handleSelectOrg(org)}
        >
            {/* Hover Actions */}
            <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                {
                    currentOrgId != org._id && (
                        <TooltipProvider>
                            <Tooltip>
                                <TooltipProvider asChild>
                                    <TooltipTrigger>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            onClick={(e: any) => {
                                                e.stopPropagation();
                                                handleSwitchOrg(org._id, org.name)
                                            }}
                                            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white backdrop-blur-xl"
                                        >
                                            <SwitchCamera className="w-4 h-4" />
                                        </Button>
                                    </TooltipTrigger>
                                    <TooltipContent side="bottom" className="bg-[#1a1a2e] text-white border border-white/10 shadow-xl">
                                        Switch to This Organisation
                                    </TooltipContent>
                                </TooltipProvider>
                            </Tooltip>
                        </TooltipProvider>
                    )
                }

                <TooltipProvider>
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={(e: any) => {
                                    e.stopPropagation();
                                    openEditModal(org);
                                }}
                                className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white backdrop-blur-xl"
                            >
                                <Edit2 className="w-4 h-4" />
                            </Button>
                        </TooltipTrigger>

                        <TooltipContent
                            side="bottom"
                            className="bg-[#1a1a2e] text-white border border-white/10 shadow-xl"
                        >
                            Edit
                        </TooltipContent>
                    </Tooltip>
                </TooltipProvider>

                <TooltipProvider>
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={(e: any) => {
                                    e.stopPropagation();
                                    openDeleteModal(org);
                                }}
                                className="w-8 h-8 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-400 backdrop-blur-xl"
                            >
                                <Trash2 className="w-4 h-4" />
                            </Button>
                        </TooltipTrigger>

                        <TooltipContent
                            side="bottom"
                            className="bg-[#1a1a2e] text-white border border-white/10 shadow-xl"
                        >
                            Delete
                        </TooltipContent>
                    </Tooltip>
                </TooltipProvider>


            </div>

            <div className="flex items-start justify-between mb-4">
                <div className={` rounded-xl  bg-white-200 flex items-center justify-center shadow-lg`}>
                    {/* <Building2 className="w-7 h-7" style={{ color: iconColor }} /> */}
                    <img
                        src={`${import.meta.env.VITE_API_BASE_URL}/organisation/logo/${org.logoGridFsId}`}
                        alt="Organisation Logo"
                        className="rounded object-cover max-h-10 max-w-10"
                        onError={handleImgError}
                    />

                </div>
                {currentOrgId === org._id && (
                    <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-lg shadow-green-500/50 animate-pulse"></div>
                )}
            </div>

            <h4 className="text-white font-semibold text-lg mb-4">{org.name}</h4>
        </div>
    )
}

export default OrgCard