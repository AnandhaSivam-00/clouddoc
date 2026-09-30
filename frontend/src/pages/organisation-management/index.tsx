import { Plus, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { useIsMobile } from '../../components/ui/use-mobile';
import { selectOrgId, selectOrgName } from '../../features/auth/authSlice';
import { getOrganisations } from '../../features/super-admin/organisation/organisationApi';
import { Organisation } from '../../features/super-admin/organisation/organisationTypes';
import { useAppDispatch, useAppSelector } from '../../hooks/redux-hooks';
import OrgCard from './components/OrgCard';
import CreateOrg from './modals/CreateOrg';
import DeleteOrg from './modals/DeleteOrg';
import EditOrg from './modals/EditOrg';

export function OrganizationsPage() {
  const currentOrgId = useAppSelector(selectOrgId)
  const currentOrgName = useAppSelector(selectOrgName)

  console.log(currentOrgId, currentOrgName)

  const [view, setView] = useState<'list' | 'details'>('list');
  const [selectedOrg, setSelectedOrg] = useState<Organisation | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Organisation | null>(null);
  const [editTarget, setEditTarget] = useState<Organisation | null>(null);
  const [orgName, setOrgName] = useState('');
  const [primaryThemeColor, setPrimaryThemeColor] = useState('#FF7619');
  const [secondaryThemeColor, setSecondaryThemeColor] = useState('#000000ff');
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const { organisations, error, loading } = useAppSelector(state => state.org)
  const dispatch = useAppDispatch()
  const isMobile = useIsMobile();

  useEffect(() => {
    const getOrganisationsData = async () => {
      const organisations = await dispatch(getOrganisations())

      if (getOrganisations.fulfilled.match(organisations)) {
        console.log(organisations.payload)
      }
    }
    getOrganisationsData()
  }, [])


  const filteredOrgs = organisations?.filter(org =>
    org.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // List View
  if (view === 'list') {
    return (
      <div className="min-h-screen">
        {/* Header Section */}
        <div className={`${isMobile ? 'px-4 py-4' : 'px-6 py-6'}`}>
          <div className={`flex ${isMobile ? 'flex-col gap-4' : 'items-start justify-between'} mb-6`}>
            <div>
              <h1 className={`${isMobile ? 'text-2xl' : 'text-3xl'} mb-2 font-bold text-white`}>
                Organizations
              </h1>
              <p className={`text-gray-400 ${isMobile ? 'text-sm' : ''}`}>
                Manage your organizations
                {currentOrgName && (
                  <span className="ml-2 text-[#FF7619]">• Current: {currentOrgName}</span>
                )}
              </p>
            </div>
            <Button
              onClick={() => setShowCreateModal(true)}
              className={`${isMobile ? 'h-10 px-4 text-sm w-full' : 'h-12 px-6'} rounded-xl transition-all shadow-lg text-white font-semibold`}
              style={{
                backgroundColor: '#FF7619',
                boxShadow: '0 10px 15px -3px rgba(255, 118, 25, 0.3)'
              }}
              onMouseEnter={(e: any) => e.currentTarget.style.backgroundColor = 'rgba(255, 118, 25, 0.9)'}
              onMouseLeave={(e: any) => e.currentTarget.style.backgroundColor = '#FF7619'}
            >
              <Plus className={`${isMobile ? 'w-4 h-4' : 'w-5 h-5'} mr-2`} />
              Create Organisation
            </Button>
          </div>

          {/* Search Bar */}
          <div className="relative group mb-6">
            <div className="absolute inset-0 "></div>
            <div className="relative rounded-2xl">
              <div className="flex items-center gap-3">
                <div className={`relative ${isMobile ? 'flex-1' : 'flex-1 max-w-md'}`}>
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 md:w-5 md:h-5 text-gray-500" />
                  <Input
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search organizations..."
                    style={{ paddingLeft: isMobile ? "35px" : "35px" }}
                    className={`bg-white/5 border-white/10 text-white placeholder:text-gray-500 ${isMobile ? 'h-10 pl-9 text-sm' : 'h-11 pl-10'} rounded-xl focus:border-[#FF7619]`}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Organizations Grid */}
        <div className={`${isMobile ? 'px-4 pb-6' : 'px-6 pb-8'}`}>
          <div className={`grid ${isMobile ? 'grid-cols-1 gap-4' : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6'}`}>
            {filteredOrgs?.map((org) => {
              return (
                <OrgCard key={org._id} currentOrgId={currentOrgId!} org={org} setDeleteTarget={setDeleteTarget} setEditTarget={setEditTarget} setOrgName={setOrgName} setShowDeleteModal={setShowDeleteModal} setShowEditModal={setShowEditModal} />
              );
            })}
          </div>
        </div>

        {/* Create Organization Modal */}
        <CreateOrg logoFile={logoFile} orgName={orgName} setOrgName={setOrgName} primaryThemeColor={primaryThemeColor} secondaryThemeColor={secondaryThemeColor} setLogoFile={setLogoFile} showCreateModal={showCreateModal} setShowCreateModal={setShowCreateModal} setPrimaryThemeColor={setPrimaryThemeColor} setSecondaryThemeColor={setSecondaryThemeColor} />

        {/* Edit Organization Modal */}
        <EditOrg editTarget={editTarget} logoFile={logoFile} orgName={orgName} selectedOrg={selectedOrg} setEditTarget={setEditTarget} setLogoFile={setLogoFile} setOrgName={setOrgName} setSelectedOrg={setSelectedOrg} setShowEditModal={setShowEditModal} showEditModal={showEditModal} />

        {/* Delete Confirmation Modal */}
        <DeleteOrg deleteTarget={deleteTarget} setDeleteTarget={setDeleteTarget} setShowDeleteModal={setShowDeleteModal} showDeleteModal={showDeleteModal} />
      </div>
    );
  }

  return null;
}
