import React from 'react'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../../../components/ui/dialog';
import { Edit2 } from 'lucide-react';
import { Label } from '../../../components/ui/label';
import { Input } from '../../../components/ui/input';
import { Button } from '../../../components/ui/button';
import { Organisation } from '../../../features/super-admin/organisation/organisationTypes';
import { useAppDispatch } from '../../../hooks/redux-hooks';
import { editOrganisation } from '../../../features/super-admin/organisation/organisationApi';
import { errorToastStyle, successToastStyle } from '../../../utils/toastBgColors';
import { toast } from '../../../components/ui/sonner';

export type EditOrgProps = {
    showEditModal: boolean,
    setShowEditModal: React.Dispatch<React.SetStateAction<boolean>>,
    orgName: string,
    setOrgName: React.Dispatch<React.SetStateAction<string>>,
    logoFile: File | null,
    setLogoFile: React.Dispatch<React.SetStateAction<File | null>>
    setEditTarget:React.Dispatch<React.SetStateAction<Organisation | null>>
    editTarget:Organisation | null,
    selectedOrg:Organisation | null
    setSelectedOrg:React.Dispatch<React.SetStateAction<Organisation | null>>
}

const EditOrg = (props:EditOrgProps) => {

    const {logoFile,orgName,setLogoFile,setOrgName,setShowEditModal,showEditModal,setEditTarget,editTarget,selectedOrg,setSelectedOrg}= props

    const dispatch = useAppDispatch()

    const handleEditOrg = async () => {
        if (editTarget && orgName.trim()) {
     
          const editedOrg = await dispatch(editOrganisation({
            id: editTarget._id, ...(orgName && { name: orgName }),
            ...(logoFile && { logo: logoFile }),
          }))
    
          if (editOrganisation.fulfilled.match(editedOrg)) {
            toast.success(editedOrg.payload.message, successToastStyle );
    
    
            // Update selected org if it's the one being edited
            if (selectedOrg?._id === editTarget._id) {
              setSelectedOrg({
                ...editTarget,
                name: orgName,
              });
            }
            globalThis.location.reload();
          }
          if (editOrganisation.rejected.match(editedOrg)) {
            toast.error(editedOrg.payload, errorToastStyle)
          }
    
          setShowEditModal(false);
          setEditTarget(null);
          setOrgName('');
          setLogoFile(null);
        }
      };

    return (
        <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
            <DialogContent className="bg-[#1a1a2e] border-white/10 text-white max-w-md">
                <DialogHeader>
                    <DialogTitle className="text-2xl font-bold text-white flex items-center gap-3">
                        <div
                            className="w-10 h-10 rounded-xl flex items-center justify-center shadow-lg"
                            style={{
                                backgroundColor: '#FF7619',
                                boxShadow: '0 10px 15px -3px rgba(255, 118, 25, 0.3)'
                            }}
                        >
                            <Edit2 className="w-5 h-5 text-white" />
                        </div>
                        Edit Organization
                    </DialogTitle>
                    <DialogDescription className="text-gray-400 mt-2">
                        Update organization details
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-5 py-4">
                    <div>
                        <Label htmlFor="editOrgName" className="text-gray-300 mb-2 block font-medium">
                            Organization Name
                        </Label>
                        <Input
                            id="editOrgName"
                            value={orgName}
                            onChange={(e) => setOrgName(e.target.value)}
                            placeholder="Enter organization name"
                            className="bg-white/5 border-white/10 text-white placeholder:text-gray-500 h-12 rounded-xl focus:border-[#FF7619]"
                        />
                    </div>

                    <div>
                        <Label htmlFor="editLogoUpload" className="text-gray-300 mb-2 block font-medium">
                            Logo Upload <span className="text-gray-500 text-sm">(Optional)</span>
                        </Label>
                        <div className="relative">
                            <Input
                                id="editLogoUpload"
                                type="file"
                                accept="image/*"
                                onChange={(e) => setLogoFile(e.target.files?.[0] || null)}
                                className="bg-white/5 border-white/10 text-white h-12 rounded-xl focus:border-[#FF7619] file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-[#FF7619] file:text-white hover:file:bg-[#FF7619]/90 file:cursor-pointer"
                            />
                            {logoFile && (
                                <p className="text-sm text-gray-400 mt-2">Selected: {logoFile.name}</p>
                            )}
                        </div>
                    </div>
                </div>

                <DialogFooter className="gap-2">
                    <Button
                        variant="outline"
                        onClick={() => {
                            setShowEditModal(false);
                            setEditTarget(null);
                            setOrgName('');
                            setLogoFile(null);
                        }}
                        className="border-white/10 text-gray-400 hover:bg-white/10 hover:text-white h-12 px-6 rounded-xl"
                    >
                        Cancel
                    </Button>
                    <Button
                        onClick={handleEditOrg}
                        className="h-12 px-6 rounded-xl shadow-lg text-white font-semibold"
                        style={{
                            backgroundColor: '#FF7619',
                            boxShadow: '0 10px 15px -3px rgba(255, 118, 25, 0.3)'
                        }}
                    >
                        <Edit2 className="w-4 h-4 mr-2" />
                        Save Changes
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

export default EditOrg