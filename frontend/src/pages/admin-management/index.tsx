import { useEffect, useMemo, useState } from 'react';
import { Users, UserPlus, Edit2, Trash2, Search, Phone } from 'lucide-react';

import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import Pagination from '../../components/ui/pagination';
import { toast } from '../../components/ui/sonner';
import { useIsMobile } from '../../components/ui/use-mobile';

import NoDataFound from '../../components/NoDataFound';
import CustomLoadingSpinner from '../../components/CustomLoadingSpinner';
import CustomButtonWithTooltip from '../../components/CustomButtonWithTooltip';

import { useAppDispatch, useAppSelector } from '../../hooks/redux-hooks';
import { organisationDetails } from '../../features/super-admin/organisation/organisationSlice';
import { selectedOrg } from '../../features/auth/authSlice';
import { getOrganisations } from '../../features/super-admin/organisation/organisationApi';
import { getAdmins, getSharedFilesCount } from '../../features/super-admin/admin/adminApi';

import { Admin } from '../../features/super-admin/admin/adminTypes';

import CreateAdmin from './modals/CreateAdmin';
import EditAdmin from './modals/EditAdmin';
import DeleteAdmin from './modals/DeleteAdmin';

import NavigationTab from './components/NavigationTab';
import RecentAdminActivities from './components/RecentAdminActivities';

import { errorToastStyle } from '../../utils/toastBgColors';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';


export type AdminView = 'dashboard' | 'users' | 'admins';

const TABLE_HEADERS = ["Name", "Org", "Email", "PhoneNo", "Status", "Actions"]

export function AdminModule() {
  const isMobile = useIsMobile();
  const dispatch = useAppDispatch();

  const { admins, loading } = useAppSelector(state => state.admin)
  const pagination = useAppSelector(state => state.admin.pagination)
  const organisations = useAppSelector(organisationDetails);
  const selectedOrgId = useAppSelector(selectedOrg);

  const [activeView, setActiveView] = useState<AdminView>('admins');
  const [selectedAdmin, setSelectedAdmin] = useState<Admin | null>(null);
  const [sharedFilesCount, setSharedFilesCount] = useState(0)

  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState<string>('10')

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);


  // Filter admins based on search term
  const filteredAdmins = admins?.filter(admin =>
    (admin.title + ' ' + admin.firstName + ' ' + admin.lastName).toLowerCase().includes(searchTerm.toLowerCase()) ||
    admin.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  useEffect(() => {
    dispatch(getOrganisations())
  }, [])

  useEffect(() => {
    const getAdminsData = async () => {

      const adminsData = await dispatch(getAdmins({
        limit: Number(limit),
        page: Math.max(page, 1),
        ...(selectedOrgId && { orgId: selectedOrgId })
      }))

      if (getAdmins.rejected.match(adminsData)) {
        toast.error(adminsData.payload ?? "Failed to fetch", errorToastStyle);
      }
    }
    getAdminsData()
  }, [limit, page, selectedOrgId])

  const openEditModal = (admin: Admin) => {
    setSelectedAdmin(admin);
    setShowEditModal(true)
  };

  const openDeleteModal = (admin: Admin) => {
    setSelectedAdmin(() => admin);
    setShowDeleteModal(true);
  };

  useEffect(() => {
    const getCounts = async () => {
      if (!selectedOrgId) return;

      const count = await dispatch(getSharedFilesCount({ orgId: selectedOrgId }))
      if (getSharedFilesCount.fulfilled.match(count)) {
        console.log(count)
        setSharedFilesCount(count.payload.data)
      }
      if (getSharedFilesCount.rejected.match(count)) {
        toast.error(count.payload, errorToastStyle)
      }
    }
    getCounts()

  }, [])

  const orgMap = useMemo(() => {
    const map: Record<string, string> = {};

    organisations.forEach(org => {
      map[org._id] = org.name;
    });

    return map;
  }, [organisations]);

  // Dashboard Metrics
  const metrics = [
    { label: 'Total Admins', value: admins.length, change: '+12%', icon: Users, color: 'from-blue-500 to-cyan-500' },
    { label: 'Total Active', value: admins.filter((admin) => admin.isActive).length, change: '+8%', icon: Users, color: 'from-orange-500! to-orange-600' },
    // { label: 'Active Sessions for Shared Files', value: sharedFilesCount, change: '+15%', icon: Activity, color: 'from-purple-500 to-purple-600' },
    // { label: 'Security Score', value: '87%', change: '+3%', icon: Shield, color: 'from-green-500 to-emerald-500' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className={`flex ${isMobile ? 'flex-col gap-4' : 'items-start justify-between'}`}>
        <div>
          <h1 className={`${isMobile ? 'text-2xl' : 'text-3xl'} mb-2 font-bold text-white`}>
            Admin Management
          </h1>
          <p className="text-gray-400 text-sm">Manage administrators and system settings</p>
        </div>
        <div>
          <Button
            onClick={() => setShowCreateModal(true)}
            className={`${isMobile ? 'w-full' : ''} cursor-pointer h-12 px-6 rounded-xl transition-all shadow-lg text-white font-semibold`}
            style={{
              backgroundColor: '#FF7619',
              boxShadow: '0 10px 15px -3px rgba(255, 118, 25, 0.3)'
            }}
          >
            <UserPlus className="w-5 h-5 mr-2" />
            Create Admin
          </Button>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-6">
        {metrics.map((metric, index) => {
          const Icon = metric.icon;
          return (
            <div key={index} className="relative group h-full">
              <div className="absolute inset-0 bg-gradient-to-r from-orange-500/10 to-purple-500/10 rounded-2xl blur-xl"></div>
              <div className="relative bg-[#1a1a2e]/60 backdrop-blur-xl rounded-2xl p-4 sm:p-6 border border-white/10 h-full flex flex-row justify-between items-center gap-3">
                <div className={`w-10 sm:w-12 h-10 sm:h-12 rounded-xl bg-gradient-to-br ${metric.color} flex items-center justify-center shadow-lg`}>
                  <Icon className="w-5 sm:w-6 h-5 sm:h-6 text-white" />
                </div>
                <div className=''>
                  <p className="text-[2.5rem]! sm:text-3xl font-bold text-white text-center">{metric.value}</p>
                  <p className="text-gray-400 text-xs sm:text-sm text-center">{metric.label}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Navigation Tabs */}
      <NavigationTab activeView={activeView} setActiveView={setActiveView} />

      {/* Dashboard View */}
      {activeView === 'dashboard' && (
        <div className="space-y-6">
          {/* Recent Activity */}
          <RecentAdminActivities organisations={organisations} />
        </div>

      )}
{/* List of Admins View */}
      {activeView === 'admins' && (
        <div className="space-y-6">
          <div className="relative group">
            <div className="absolute inset-0 bg-gradient-to-r from-orange-500/10 to-purple-500/10 rounded-3xl blur-xl"></div>
            <div className="relative bg-[#1a1a2e]/60 backdrop-blur-xl rounded-3xl p-4 sm:p-6 border border-white/10">
              <div className={`flex ${isMobile ? 'flex-col gap-4' : 'items-center justify-between mb-6'}`}>
                <h3 className="text-white text-lg font-semibold">List of Admins</h3>
                <div className={`flex gap-1 ${isMobile ? "flex-col gap-3" : "flex-row"}`}>
                  <div className={`relative ${isMobile ? 'w-full' : 'w-60'}`}>
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
                    <Input
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Search admins by name or email"
                      className={`w-full pl-11 bg-white/5 border-white/10 text-white placeholder:text-gray-500 rounded-xl text-sm ${isMobile ? 'h-10' : 'h-11'}`}
                    />
                  </div>
                  <div className='flex items-center gap-1'>
                    <Select value={limit} onValueChange={(value) => setLimit(value)}>
                      <SelectTrigger className={`${isMobile ? 'flex-1 h-10 p-2 text-xs px-2 min-w-0' : 'w-32 h-20'} bg-white/5 border border-white/10 text-[var(--theme-text-primary)] rounded-xl flex items-center gap-2 hover:bg-white/10 overflow-hidden`}>
                        <SelectValue placeholder="Limit" />
                      </SelectTrigger>
                      <SelectContent className="bg-[#1a1a2e] border-white/10 text-white">
                        <SelectItem value="5">5</SelectItem>
                        <SelectItem value="10">10</SelectItem>
                        <SelectItem value="20">20</SelectItem>
                        <SelectItem value="50">50</SelectItem>
                        <SelectItem value="100">100</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                </div>

              </div>
              <div className={`${isMobile ? 'mb-6' : ''}`}>
                {isMobile ? (
                  // Mobile Card View
                  <div className="space-y-3 mt-3">
                    {loading ? (
                      <CustomLoadingSpinner
                        isTable={false}
                        loading={loading}
                        gridStyle='gap-y-3'
                        skHeight='h-20'
                      />
                    ) : filteredAdmins.map((admin) => (
                      <div
                        key={admin._id}
                        className="bg-white/5 rounded-xl p-4 border border-white/200  hover:border-white/20 transition-colors"
                      >
                        <div className="flex items-start justify-between mb-3 gap-2">
                          <div className="flex items-center gap-3 flex-1 min-w-0">
                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center text-white font-semibold shrink-0">
                              {admin.firstName.split(' ').map(n => n[0]).join('')}
                            </div>
                            <div className="min-w-0 flex-1">
                              <h3 className="text-white font-medium truncate text-sm">{admin.title + ' ' + admin.firstName + ' ' + admin.lastName}</h3>
                              <p className="text-gray-400 text-xs truncate">{admin.email}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <div className={`w-2 h-2 rounded-full ${admin.isActive ? "bg-green-500" : "bg-red-500"}`}></div>
                            <span className={`text-xs ${admin.isActive ? 'text-green-400' : 'text-red-400'}`}>
                              {admin.isActive ? 'Active' : 'Inactive'}
                            </span>
                          </div>
                        </div>

                        <div className="space-y-2 mb-3 text-xs">
                          <div className="flex justify-between">
                            <span className="text-gray-400">org</span>
                            <span className="text-gray-300 truncate ml-2">{orgMap[admin.orgId] || "-"}</span>
                          </div>
                        </div>
                        <div className="space-y-2 mb-3 text-xs">
                          <div className="flex justify-between">
                            <span className="text-gray-400">Phone</span>
                            <span className="text-gray-300 truncate ml-2">{admin.phoneNo ? admin.phoneNo : "NA"}</span>
                          </div>
                        </div>

                        <div className="flex gap-2 pt-3 border-t border-white/200">

                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEditModal(admin)}
                            className="flex-1 h-9 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white text-xs"
                          >
                            <Edit2 className="w-4 h-4 mr-1" />
                            Edit
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openDeleteModal(admin)}
                            className="flex-1 h-9 rounded-lg hover:bg-red-500/20 text-gray-400 hover:text-red-400 text-xs"
                          >
                            <Trash2 className="w-4 h-4 mr-1" />
                            Delete
                          </Button>
                        </div>
                      </div>
                    ))}

                    <NoDataFound
                      isTable={false}
                      dataLength={filteredAdmins.length}
                      loading={loading}
                      customText="Hey... No Admins Found!"
                    />

                  </div>
                ) : (
                  // Desktop Table View
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-white/5">
                          {TABLE_HEADERS.map((header, index) => (<th className="text-left py-3 px-4 text-xs uppercase text-gray-400" key={index}>{header}</th>))}
                        </tr>
                      </thead>
                      <tbody>
                        {filteredAdmins.length === 0 || loading ? (
                          <CustomLoadingSpinner
                            isTable={true}
                            tableRowLength={6}
                            loading={loading}
                          />
                        ) : filteredAdmins.map((admin) => (
                          <tr key={admin._id} className="border-b border-white/5 hover:bg-white/5 transition-colors group/item">
                            <td className="py-4 px-4">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center text-white font-semibold">
                                  {admin.firstName.split(' ').map(n => n[0]).join('')}
                                </div>
                                <span className="text-white">{admin.title + ' ' + admin.firstName + ' ' + admin.lastName}</span>
                              </div>
                            </td>
                            <td className="py-4 px-4 text-gray-400">
                              {admin?.orgId && orgMap[admin?.orgId] || "—"}
                            </td>

                            <td className="py-4 px-4 text-gray-400">{admin.email}</td>
                            <td className="py-4 px-4 text-white">
                              <div className="flex items-center gap-2 text-gray-400">
                                <Phone className="w-4 h-4" />
                                <span>{admin.phoneNo ? admin.phoneNo : "NA"}</span>
                              </div>
                            </td>
                            <td className="py-4 px-4">
                              <div className="flex items-center gap-2">
                                <div className={`w-2 h-2 rounded-full ${admin.isActive ? "bg-green-500" : "bg-red-500"}`}></div>
                                {admin.isActive ? (<span className="text-green-400">Active</span>) : (<span className="text-red-400">Inactive</span>)}
                              </div>
                            </td>
                            <td className="py-4 px-4">
                              <div className="flex items-center gap-2">
                                <CustomButtonWithTooltip
                                  buttonStyle="w-8 h-8 group-hover/item:bg-white/20 rounded-lg hover:bg-red-500/20 text-gray-400 hover:text-red-400 cursor-pointer"
                                  tooltip="Delete admin"
                                  icon={<Trash2 className="w-4 h-4" />}
                                  onClick={() => openDeleteModal(admin)}
                                />
                                <CustomButtonWithTooltip
                                  buttonStyle="w-8 h-8 group-hover/item:bg-white/20 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white cursor-pointer"
                                  tooltip="Edit admin details"
                                  icon={<Edit2 className="w-4 h-4" />}
                                  onClick={() => openEditModal(admin)}
                                />
                              </div>
                            </td>
                          </tr>
                        ))}

                        <NoDataFound
                          isTable={true}
                          tableRowLength={6}
                          dataLength={filteredAdmins.length}
                          loading={loading}
                          customText="Hey... No Admins Found!"
                        />

                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
          <Pagination
            currentPage={page}
            onPageChange={setPage}
            totalPages={pagination.totalPages}
          />

        </div>
      )}
      

      {/* Create Admin Modal */}
      <CreateAdmin organisations={organisations} setShowCreateModal={setShowCreateModal} showCreateModal={showCreateModal} />

      {/* Edit Admin Modal */}
      <EditAdmin selectedAdmin={selectedAdmin} setSelectedAdmin={setSelectedAdmin} setShowEditModal={setShowEditModal} showEditModal={showEditModal} organisations={organisations} />

      {/* Delete Confirmation Modal */}
      <DeleteAdmin selectedAdmin={selectedAdmin} setSelectedAdmin={setSelectedAdmin} setShowDeleteModal={setShowDeleteModal} showDeleteModal={showDeleteModal} />

    </div>
  );
}
