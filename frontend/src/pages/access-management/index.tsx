import { Activity, JSX, useState } from "react";
import { Outlet, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useDispatch } from "react-redux";

import { Shield } from "lucide-react";

import {
    Breadcrumb,
    BreadcrumbList,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbPage,
    BreadcrumbSeparator
} from "../../components/ui/breadcrumb";
import { Button } from "../../components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../components/ui/tabs";
import { useIsMobile } from "../../components/ui/use-mobile";

import { useAppSelector } from "../../hooks/redux-hooks";
import { AppDispatch } from "../../store";

import OrgFilter from "../../components/OrgFilter";

import FileSharing from "./views/FileSharing";

import { authUser } from '../../features/auth/authSlice';
import { permissionError, permissionsList, setPermissionsFlowPersist } from "../../features/permissions/permissionsSlice";

import { SelectedResourceDataType } from "./types";


export const AccessManagementLayout = (): JSX.Element => {
    const isMobile = useIsMobile();
    const dispatch = useDispatch<AppDispatch>();
    const user = useAppSelector(authUser);
    const { loading } = useAppSelector(permissionsList)
    const error = useAppSelector(permissionError)

    const location = useLocation();
    const currentPath = location.pathname;
    const navigate = useNavigate();

    const [searchParams, setSearchParams] = useSearchParams();

    const [selectedResourceData, setSelectedResourceData] = useState<SelectedResourceDataType | null>(null);

    const handleButtonClick = async () => {
        if(currentPath.includes('details') && selectedResourceData != null) {
            console.log("Selected Resource Data:", selectedResourceData);
            
            dispatch(
                setPermissionsFlowPersist({
                    selectedResources: [selectedResourceData],
                    selectedUsers: [],
                    selectedCapabilities: [],
                    overrideParent: false,
                    expirationDate: '',
                    lastestStep: 2
                })
            );
            navigate(`${currentPath.split('access')[0]}access/permissions-flow?opt=bulk&id=${selectedResourceData?.resourceId}`)
            console.log("Navigating to permissions flow for resource:", selectedResourceData?.resourceId)
        }
        else {
            navigate(`${currentPath}/permissions-flow?opt=bulk`)
        }
    };

    const activeTab = ["permission", "file-sharing"].includes(searchParams.get('tab') || '') ? searchParams.get('tab') ?? undefined : 'permission';

    const handleTabSwitch = (tab: string) => {
        const params = new URLSearchParams(searchParams);
        params.set('tab', tab);
        setSearchParams(params);
    }

    return (
        <main className="min-h-screen w-full overflow-x-hidden">
            <div className={`${isMobile ? '' : 'px-6 pb-6'} w-full overflow-x-hidden`}>
                <div className={`flex ${isMobile ? 'flex-col gap-4' : 'items-start justify-between'} mb-4`}>
                    <div>
                        <div className="flex flex-row justify-start gap-x-3 mb-2">
                            <Breadcrumb>
                                <BreadcrumbList>
                                    <BreadcrumbItem>
                                        <BreadcrumbLink
                                            to={`/${user?.role}/access`}
                                            className={currentPath.includes('/details') || currentPath.includes('/permissions-flow')
                                                ? "text-gray-400" : "text-white"
                                            }
                                        >
                                            <h1 className={`mb-2 font-semibold ${isMobile ? 'text-lg' : 'text-3xl'}`}>Access Management</h1>
                                        </BreadcrumbLink>
                                    </BreadcrumbItem>
                                    {currentPath.includes('/details') && (
                                        <>
                                            <BreadcrumbSeparator className={`[&>svg]:${isMobile ? 'size-3' : 'size-3.7'} ps-1 pe-0.5`} />
                                            <BreadcrumbItem>
                                                <BreadcrumbPage className={`mb-2 font-semibold text-white ${isMobile ? 'text-lg' : 'text-3xl'}`}>
                                                    Details
                                                </BreadcrumbPage>
                                            </BreadcrumbItem>
                                        </>
                                    )}
                                    {currentPath.includes('/permissions-flow') && (
                                        <>
                                            <BreadcrumbSeparator className={`[&>svg]:${isMobile ? 'size-3' : 'size-3.7'} ps-1 pe-0.5`} />
                                            <BreadcrumbItem>
                                                <BreadcrumbPage className={`mb-2 font-semibold text-white ${isMobile ? 'text-lg' : 'text-3xl'}`}>
                                                    Permissions Flow
                                                </BreadcrumbPage>
                                            </BreadcrumbItem>
                                        </>
                                    )}
                                </BreadcrumbList>
                            </Breadcrumb>
                        </div>
                        <p className={`text-gray-400 ${isMobile ? 'text-xs' : 'text-sm'}`}>
                            Manage access levels and permissions
                        </p>
                    </div>
                    <div style={{ visibility: !currentPath.includes('permissions-flow') && !loading ? 'visible' : 'hidden' }}>
                        <Button
                            onClick={handleButtonClick}
                            className={`${isMobile ? 'w-full h-10 text-sm' : 'h-12 px-6 text-base'} rounded-xl transition-all shadow-lg text-white font-semibold cursor-pointer`}
                            style={{
                                backgroundColor: '#FF7619',
                                boxShadow: '0 10px 15px -3px rgba(255, 118, 25, 0.3)'
                            }}
                            onMouseEnter={(e: any) => e.currentTarget.style.backgroundColor = 'rgba(255, 118, 25, 0.9)'}
                            onMouseLeave={(e: any) => e.currentTarget.style.backgroundColor = '#FF7619'}
                            disabled={error !== null || (selectedResourceData === null && currentPath.includes('details'))}
                        >
                            <Shield className={`${isMobile ? 'w-4 h-4' : 'w-5 h-5'} mr-2`} />
                            {isMobile ? 'Permissions' : 'Provide Permissions'}
                        </Button>
                    </div>
                    <Activity mode={user?.role === "super-admin" && currentPath.includes('permissions-flow') ? 'visible' : 'hidden'}>
                        <OrgFilter />
                    </Activity>
                </div>

                <Tabs 
                    defaultValue="permission" 
                    value={activeTab}
                    className="flex flex-col"
                    onValueChange={handleTabSwitch}
                >
                    <div className="relative flex flex-col sm:flex-row justify-between items-center gap-2 lg:gap-5!">
                        <Activity mode={currentPath.includes('permissions-flow') ? 'hidden' : 'visible'}>
                            <TabsList className="bg-black/20 p-1 rounded-lg border border-white/5 h-12">
                                <TabsTrigger
                                    value="permission"
                                    className="flex-1 px-4 lg:px-7 text-md lg:text-lg! font-semibold rounded-lg! data-[state=active]:bg-[#413d3b] data-[state=active]:text-white! text-gray-400 hover:text-white transition-all duration-200 cursor-pointer"
                                >
                                    Shared Permissions
                                </TabsTrigger>
                                <TabsTrigger
                                    value="file-sharing"
                                    className="flex-1 px-4 lg:px-7 text-md lg:text-lg! font-semibold rounded-lg! data-[state=active]:bg-[#322e2b] data-[state=active]:text-white! text-gray-400 hover:text-white transition-all duration-200 cursor-pointer"
                                >
                                    File Sharing
                                </TabsTrigger>
                            </TabsList>
                        </Activity>

                        {/* Organisation Filter - Super Admin Only */}
                        <Activity mode={user?.role === "super-admin" && !currentPath.includes('permissions-flow') ? 'visible' : 'hidden'}>
                            <OrgFilter className="ps-4 pe-0! py-0! mb-0!" />
                        </Activity>
                    </div>

                    <TabsContent value="permission" className="m-0 min-h-screen">
                        <section>
                            <Outlet
                                context={{ selectedResourceData, setSelectedResourceData }}
                            />
                        </section>
                    </TabsContent>
                    <TabsContent value="file-sharing" className="m-0 min-h-screen">
                        <section>
                            <FileSharing />
                        </section>
                    </TabsContent>
                </Tabs>
            </div>
        </main>
    )
}
