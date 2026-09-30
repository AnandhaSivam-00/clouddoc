import { useEffect, useMemo, useState } from 'react';
import { UserPlus, Edit2, Trash2, Search, Mail, Phone } from 'lucide-react';

import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Badge } from '../../components/ui/badge';
import { toast } from '../../components/ui/sonner';
import { useIsMobile } from '../../components/ui/use-mobile';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';

import OrgFilter from '../../components/OrgFilter';
import NoDataFound from '../../components/NoDataFound';
import CustomLoadingSpinner from '../../components/CustomLoadingSpinner';
import CustomButtonWithTooltip from '../../components/CustomButtonWithTooltip';
import StatsCard from './components/StatsCard';

import { useAppDispatch, useAppSelector } from '../../hooks/redux-hooks';

import { getUsers } from '../../features/super-admin/user/userApi';
import { organisationDetails } from '../../features/super-admin/organisation/organisationSlice';
import { authUser, selectedOrg } from '../../features/auth/authSlice';

import DeleteUser from './modals/DeleteUser';
import EditUser from './modals/EditUser';
import CreateUser from './modals/CreateUser';

import { User, UserType } from '../../features/super-admin/user/userTypes';
import { formatActionName } from '../../utils/index';
import { CategoryTypes, EXTERNAL_CATEGORIES, INTERNAL_CATEGORIES } from "../../utils/enums/category.enums"

const TABLE_HEADERS = ["User", "Email", "PhoneNo", "Category", "Status", "Last Active", "Actions"]

export function CompleteUserManagement() {
  const isMobile = useIsMobile();

  const dispatch = useAppDispatch();
  const user = useAppSelector(authUser)
  const { users, loading } = useAppSelector(state => state.user)
  const selectedOrgId = useAppSelector(selectedOrg);
  const organisations = useAppSelector(organisationDetails)

  const [userType, setUserType] = useState<UserType>('internal');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole] = useState<string>('all');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);
  const [editTarget, setEditTarget] = useState<User | null>(null);
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)

  useEffect(() => {
    if (!user) return
    const getUsersData = async () => {
      const finalOrgId = user?.role === "super-admin" ? selectedOrgId : user.orgId
      const usersData = await dispatch(getUsers({ limit, page, ...(finalOrgId && { orgId: finalOrgId }), }))
      if (getUsers.rejected.match(usersData)) {
        toast.error(usersData.payload)
      }
    }
    getUsersData()
  }, [user, limit, page, selectedOrgId])

  const openEditModal = (user: User) => {
    setEditTarget(user);
    setShowEditModal(true)
  };

  const filteredUsers = useMemo(() => {
    return users?.filter((user) => {
      const fullName = user.title + ' ' + user.firstName + ' ' + user.lastName
      const matchesSearch =
        fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.role.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesRole = filterRole === 'all' || user.role === filterRole;
      const matchesCategory = filterCategory === 'all' || user.category === filterCategory;

      const matchesStatus =
        filterStatus === 'all' ||
        (filterStatus === 'Active' && user.isActive) ||
        (filterStatus === 'Inactive' && !user.isActive);

      const matchesUserType =
        userType === 'internal'
          ? INTERNAL_CATEGORIES.includes(user.category)
          : EXTERNAL_CATEGORIES.includes(user.category);

      return (matchesSearch && matchesRole && matchesCategory && matchesStatus && matchesUserType);
    });
  }, [users, searchTerm, filterRole, filterCategory, filterStatus, userType,]);

  const filteredCategoryValues: CategoryTypes[] =
    userType === 'internal'
      ? INTERNAL_CATEGORIES
      : EXTERNAL_CATEGORIES;

  const totalUsers = users?.length;
  const activeUsers = users?.filter((u) => u.isActive === true).length;
  const inactiveUsers = users?.filter((u) => u.isActive === false).length;

  const getRoleBadgeStyle = (role: string) => {
    switch (role) {
      case 'Admin':
        return {
          backgroundColor: 'rgba(154, 24, 251, 0.2)',
          color: 'rgba(154, 24, 251, 1)',
          borderColor: 'rgba(0, 188, 212, 0.3)'
        };
      case 'Moderator':
        return {
          backgroundColor: 'rgba(59, 130, 246, 0.2)',
          color: 'rgb(200, 100, 200)',
          borderColor: 'rgba(59, 130, 246, 0.3)'
        };
      case 'User':
        return {
          backgroundColor: 'rgba(34, 197, 94, 0.2)',
          color: 'rgb(74, 222, 128)',
          borderColor: 'rgba(34, 197, 94, 0.3)'
        };
      default:
        return {
          backgroundColor: 'rgba(107, 114, 128, 0.2)',
          color: 'rgb(156, 163, 175)',
          borderColor: 'rgba(107, 114, 128, 0.3)'
        };
    }
  };

  const getStatusColor = (status: boolean) => {
    return status ? 'bg-green-500' : 'bg-gray-500';
  };

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className={`flex ${isMobile ? 'flex-col gap-4' : 'items-start justify-between'}`}>
        <div className="flex-1">
          <h1
            className={`${isMobile ? 'text-2xl' : 'text-3xl'} mb-2 font-bold text-white`}
          >
            User Management
          </h1>
          <p className="text-gray-400 text-sm">Manage user accounts and permissions</p>
        </div>
        <Button
          onClick={() => setShowAddModal(true)}
          className={`${isMobile ? 'w-full' : ''} cursor-pointer h-12 px-6 bg-[#9A18FB] hover:bg-[#9A18FB]/90 rounded-xl transition-all shadow-lg text-white font-semibold`}
        >
          <UserPlus className="w-5 h-5 mr-2" />
          Add User
        </Button>
      </div>

      {/* Stats Cards */}
      <StatsCard activeUsers={activeUsers} totalUsers={totalUsers} />

      {/* User Type Tabs */}
      <div className="relative group">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-500/10 to-cyan-500/10 rounded-2xl blur-xl"></div>
        <div className="relative bg-[#1a1a2e]/60 backdrop-blur-xl rounded-2xl p-4 border border-white/10 flex flex-col sm:flex-row justify-between items-center">
          <div className={`flex ${isMobile ? 'flex-col gap-2' : 'gap-2'}`}>
            {new Array({ key: "internal", value: "Internal Users" }, { key: "external", value: "External Users" }).map((user, ind) => (
              <Button
                onClick={() => {
                  if (ind == 0) setUserType('internal')
                  else setUserType('external')
                }}
                variant="ghost"
                key={ind}
                className={`${isMobile ? 'w-full' : ''} h-11 px-5 rounded-xl font-medium transition-all cursor-pointer ${userType === user.key
                  ? 'bg-gradient-to-r from-blue-500 to-cyan-500 text-white shadow-lg'
                  : 'text-gray-400 hover:text-white hover:bg-white/10'
                  }`}
              >
                {user.value}
              </Button>
            ))}
          </div>

          {user?.role === "super-admin" && (
            <OrgFilter className='pb-0! mb-0!' />
          )}
        </div>
      </div>

      {/* Search and Filters */}
      <div className={`${isMobile ? 'grid grid-cols-1 gap-3' : 'flex gap-3 flex-wrap'}`}>
        <div className={`relative ${isMobile ? 'col-span-1' : 'flex-1 min-w-[300px]'}`}>
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
          <Input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search users..."
            className="w-full pl-11 bg-[#1a1a2e]/60 border-white/10 text-white placeholder:text-gray-500 h-12 rounded-xl text-sm"
          />
        </div>
        <div className={`${isMobile ? 'grid grid-cols-2 gap-3' : 'flex items-center gap-3'}`}>
          <Select value={filterCategory} onValueChange={(value) => setFilterCategory(value)}>
            <SelectTrigger className={`w-full h-12 bg-[#1a1a2e]/60 border border-white/10 text-white rounded-xl flex items-center gap-2 px-3 text-sm hover:bg-white/5`}>
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent className="bg-[#1a1a2e] border border-white/10 text-white overflow-y-auto">
              <SelectItem value="all">All Categories</SelectItem>
              {filteredCategoryValues.map((category) => (
                <SelectItem key={category} value={category}>
                  {formatActionName(category)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={filterStatus} onValueChange={(value) => setFilterStatus(value)}>
            <SelectTrigger className={`w-full h-12 bg-[#1a1a2e]/60 border border-white/10 text-white rounded-xl flex items-center gap-2 px-3 text-sm hover:bg-white/5`}>
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent className="bg-[#1a1a2e] border border-white/10 text-white overflow-y-auto">
              <SelectItem value="all">All Status</SelectItem>
              {["Active", "Inactive"].map((status) => (
                <SelectItem key={status} value={status}>
                  {status}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Users Table / Mobile Cards */}
      <div className="relative group">
        <div className="absolute inset-0 bg-gradient-to-r from-[var(--cyan)]/10 to-cyan-500/10 rounded-3xl blur-xl"></div>
        <div className="relative bg-[#1a1a2e]/60 backdrop-blur-xl rounded-3xl p-4 sm:p-6 border border-white/10">
          {isMobile ? (
            // Mobile Card View
            <div className="space-y-3">
              {loading ? (
                <CustomLoadingSpinner
                  isTable={false}
                  loading={loading}
                  gridStyle='gap-y-3'
                />
              ) : filteredUsers?.map((user) => (
                <div
                  key={user._id}
                  className="bg-white/5 rounded-xl p-4 border border-white/200 hover:border-white/20 transition-colors"
                >
                  <div className="flex items-start justify-between mb-3 gap-2 min-w-0">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div
                        className="w-10 h-10 rounded-full flex items-center justify-center text-white shadow-lg shrink-0"
                        style={{
                          background: 'linear-gradient(to bottom right, #FF7619, rgba(154, 24, 251, 1))',
                          boxShadow: '0 10px 15px -3px rgba(255, 118, 25, 0.3)'
                        }}
                      >
                        {user?.firstName.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="text-white font-medium truncate text-sm">{user?.title + ' ' + user?.firstName + ' ' + user?.lastName}</h3>
                        <p className="text-gray-400 text-xs truncate">{user.email}</p>
                      </div>
                    </div>
                    <Badge className="border shrink-0 text-xs" style={getRoleBadgeStyle(user.role)}>
                      {user.role}
                    </Badge>
                  </div>

                  <div className="space-y-2 mb-3 text-xs">
                    <div className="flex justify-between">
                      <span className="text-gray-400">Category</span>
                      <span className="text-gray-300 truncate ml-2">{formatActionName(user.category)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Phone</span>
                      <span className="text-gray-300 truncate ml-2">{user?.phoneNo || "NA"}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Status</span>
                      <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${getStatusColor(user.isActive)}`}></div>
                        <span className={`text-xs ${user.isActive ? 'text-green-400' : 'text-gray-400'}`}>
                          {user.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Last Active</span>
                      <span className="text-gray-300 text-xs">{new Date(user.lastLoginAt).toLocaleDateString()}</span>
                    </div>
                  </div>

                  <div className="flex gap-2 pt-3 border-t border-white/200">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openEditModal(user)}
                      className="flex-1 h-9 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white text-xs"
                    >
                      <Edit2 className="w-4 h-4 mr-1" />
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setDeleteTarget(user)
                        setShowDeleteModal(true)
                      }}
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
                dataLength={filteredUsers.length}
                loading={loading}
                customText="Hey... No Users Found!"
              />
            </div>
          ) : (
            // Desktop Table View
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-white/5">
                    {TABLE_HEADERS.map((header) => (<th className="text-left py-3 px-4 text-xs uppercase text-gray-400" key={header}>{header}</th>))}
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <CustomLoadingSpinner
                      isTable={true}
                      tableRowLength={7}
                      loading={loading}
                    />
                  ) : filteredUsers?.map((user) => (
                    <tr
                      key={user._id}
                      className="border-b border-white/5 hover:bg-white/5 transition-colors group/item"
                    >
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-3">
                          <div
                            className="w-10 h-10 rounded-full flex items-center justify-center text-white shadow-lg"
                            style={{
                              background: 'linear-gradient(to bottom right, #FF7619, rgba(154, 24, 251, 1))',
                              boxShadow: '0 10px 15px -3px rgba(255, 118, 25, 0.3)'
                            }}
                          >
                            {user?.firstName.charAt(0).toUpperCase()}
                          </div>
                          <span className="text-white">{user.title + " " + user.firstName + " " + user.lastName}</span>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-2 text-gray-400">
                          <Mail className="w-4 h-4" />
                          <span>{user.email}</span>
                        </div>
                      </td>
                      <td className="py-4 px-4 text-white">
                        <div className="flex items-center gap-2 text-gray-400">
                          <Phone className="w-4 h-4" />
                          <span>{user?.phoneNo ? user?.phoneNo : "NA"}</span>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <span className="text-gray-300 text-sm">{formatActionName(user.category)}</span>
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-2">
                          <div className={`w-2 h-2 rounded-full ${getStatusColor(user.isActive)}`}></div>
                          <span className={user.isActive === true ? 'text-green-400' : 'text-gray-400'}>
                            {user.isActive ? ("Active") : ("Inactive")}
                          </span>
                        </div>
                      </td>
                      <td className="py-4 px-4 text-gray-400 text-sm">{new Date(user.lastLoginAt).toDateString()}</td>
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-2">
                          <CustomButtonWithTooltip 
                            buttonStyle="w-8 h-8 group-hover/item:bg-white/20 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white cursor-pointer"
                            tooltip="Edit user"
                            icon={<Edit2 className="w-4 h-4" />}
                            onClick={() => openEditModal(user)}
                          />

                          <CustomButtonWithTooltip 
                            buttonStyle="w-8 h-8 group-hover/item:bg-white/20 rounded-lg hover:bg-red-500/20 text-gray-400 hover:text-red-400 cursor-pointer"
                            tooltip="Delete user"
                            icon={<Trash2 className="w-4 h-4" />}
                            onClick={() => {
                              setDeleteTarget(user)
                              setShowDeleteModal(true)
                            }}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}

                  <NoDataFound
                    isTable={true}
                    dataLength={filteredUsers.length}
                    tableRowLength={7}
                    loading={loading}
                    customText="Hey... No Users Found!"
                  />
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Create User Modal */}
      <CreateUser setShowAddModal={setShowAddModal} setUserType={setUserType} showAddModal={showAddModal} organisations={organisations}
      />

      {/* Edit User Modal */}
      <EditUser editTarget={editTarget} setEditTarget={setEditTarget} setShowEditModal={setShowEditModal} showEditModal={showEditModal} organisations={organisations} />

      {/* Delete Confirmation Modal */}
      <DeleteUser deleteTarget={deleteTarget} setDeleteTarget={setDeleteTarget} setShowDeleteModal={setShowDeleteModal} showDeleteModal={showDeleteModal} />
    </div>
  );
}
