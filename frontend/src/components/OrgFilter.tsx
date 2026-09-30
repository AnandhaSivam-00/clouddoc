
import { FC, useEffect } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { useIsMobile } from './ui/use-mobile';

import { useAppDispatch, useAppSelector } from '../hooks/redux-hooks';

import { selectedOrg, updateSelectedOrg } from '../features/auth/authSlice';
import { organisationDetails } from '../features/super-admin/organisation/organisationSlice';
import { getOrganisations } from '../features/super-admin/organisation/organisationApi';
import { Building2 } from 'lucide-react';


type Props = {
    className?: string;
}

const OrgFilter: FC<Props> = ({ className }) => {
    const [searchParams] = useSearchParams();
    const location = useLocation();
    const navigate = useNavigate();

    const dispatch = useAppDispatch();
    const organisationList = useAppSelector(organisationDetails);
    const selectedOrgId = useAppSelector(selectedOrg);
    const isMobile = useIsMobile();


    useEffect(() => {
        const fetchOrganisations = async () => {
            await dispatch(getOrganisations());
        };

        if (organisationList && organisationList.length === 0) {
            fetchOrganisations();
        }
    }, [dispatch])

    // Syncing with the URL
    useEffect(() => {
        const params = new URLSearchParams(searchParams);
        const tab = params.get('tab');
        console.log(tab)

        // If no orgId, just preserve the tab if it exists
        if (!selectedOrgId) {
            if (tab) {
                navigate(`${location.pathname}?tab=${tab}`, { replace: true });
            }
            return;
        }


        if (searchParams.get('orgId') !== selectedOrgId) {
            if (tab) {
                navigate(`${location.pathname}?orgId=${selectedOrgId}&tab=${tab}`, { replace: true });
            } else {
                navigate(`${location.pathname}?orgId=${selectedOrgId}`, { replace: true });
            }
        }
    }, [selectedOrgId, location.pathname]);

    return (
        <div
            className={`${isMobile ? 'order-1 pb-4' : 'order-2'} w-auto flex items-center ${isMobile ? 'justify-start' : 'justify-end'} mb-2 ${className}`}
        >
            <div className={`flex items-center gap-3 ${isMobile ? 'w-full' : 'w-auto'} `}>
                {/* <span className="text-sm text-gray-400 whitespace-nowrap">
                    Select Org:
                </span> */}

                <Select
                    value={selectedOrgId || searchParams.get('orgId') || ""}
                    onValueChange={(value) => {
                        dispatch(updateSelectedOrg(value));
                        const params = new URLSearchParams(searchParams);
                        const tab = params.get('tab');

                        if (tab) {
                            navigate(`${location.pathname}?orgId=${value}&tab=${tab}`, { replace: true });
                        } else {
                            navigate(`${location.pathname}?orgId=${value}`, { replace: true });
                        }
                    }}
                >
                    <SelectTrigger className="w-full sm:w-64 bg-white/5 border-white/10 text-white">
                        <Building2 className="w-3.5 h-3.5 text-gray-400" /><SelectValue placeholder="Choose organisation" />
                    </SelectTrigger>

                    <SelectContent className="bg-[#1a1a2e] border-white/10 text-white">
                        {organisationList?.map((org: any) => (
                            <SelectItem key={org._id} value={org._id}>
                                {org.name}
                            </SelectItem>
                        ))}
                        <SelectItem key={"all"} value={"all"}>
                            All Organisations
                        </SelectItem>
                    </SelectContent>
                </Select>
            </div>
        </div>
    )
}

export default OrgFilter
