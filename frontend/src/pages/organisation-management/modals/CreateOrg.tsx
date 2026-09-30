import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../../../components/ui/dialog';
import { Plus } from 'lucide-react';
import { Input } from '../../../components/ui/input';
import { Button } from '../../../components/ui/button';
import { Label } from '../../../components/ui/label';
import React from 'react';
import { CreateOrgPayload } from '../../../features/super-admin/organisation/organisationTypes';
import { useAppDispatch } from '../../../hooks/redux-hooks';
import { createOrganisation } from '../../../features/super-admin/organisation/organisationApi';
import { toast } from '../../../components/ui/sonner';
import { errorToastStyle, successToastStyle } from '../../../utils/toastBgColors';

export type CreateOrgProps= {
    showCreateModal:boolean,
    setShowCreateModal: React.Dispatch<React.SetStateAction<boolean>>,
    primaryThemeColor:string,
    setPrimaryThemeColor:React.Dispatch<React.SetStateAction<string>>,
    orgName:string,
    setOrgName:React.Dispatch<React.SetStateAction<string>>,
    secondaryThemeColor:string,
    setSecondaryThemeColor:React.Dispatch<React.SetStateAction<string>>,
    logoFile:File | null,
    setLogoFile: React.Dispatch<React.SetStateAction<File | null>>

}



const CreateOrg = (props:CreateOrgProps) => {
    const {showCreateModal,setShowCreateModal,orgName,setOrgName,primaryThemeColor,setPrimaryThemeColor,secondaryThemeColor,setSecondaryThemeColor,logoFile,setLogoFile} = props

    const dispatch = useAppDispatch()

     const handleCreateOrg = async () => {
    
        if (orgName.trim()) {
         
          let payload: CreateOrgPayload = {
            name: orgName,
            logo: logoFile,
            themeColor: {
              primaryColor: primaryThemeColor,
              secondaryColor: secondaryThemeColor
            }
          }

          const org = await dispatch(createOrganisation(payload))
    
          if (createOrganisation.fulfilled.match(org)) {
            toast.success(org.payload.message, successToastStyle )
            console.log(org.payload)
          }
          if (createOrganisation.rejected.match(org)) {
            toast.error(org.payload,  errorToastStyle )
          }
          setOrgName('');
          setPrimaryThemeColor('#FF7619');
          setSecondaryThemeColor("")
          setLogoFile(null);
          setShowCreateModal(false);
        }
      };
    
  return (
    <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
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
                  <Plus className="w-5 h-5 text-white" />
                </div>
                Create New Organization
              </DialogTitle>
              <DialogDescription className="text-gray-400 mt-2">
                Add a new organization to the system
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-5 py-4">
              <div>
                <Label htmlFor="orgName" className="text-gray-300 mb-2 block font-medium">
                  Organization Name
                </Label>
                <Input
                  id="orgName"
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  placeholder="Enter organization name"
                  className="bg-white/5 border-white/10 text-white placeholder:text-gray-500 h-12 rounded-xl focus:border-[#FF7619]"
                  onKeyDown={(e) => e.key === 'Enter' && handleCreateOrg()}
                />
              </div>

              <div>
                <Label htmlFor="themeColor" className="text-gray-300 mb-2 block font-medium">
                  Theme Color
                </Label>
                <div className="flex items-center gap-3">
                  <input
                    id="themeColor"
                    type="color"
                    value={primaryThemeColor}
                    onChange={(e) => setPrimaryThemeColor(e.target.value)}
                    className="w-16 h-12 rounded-xl cursor-pointer bg-white/5 border border-white/10"
                    style={{ padding: '4px' }}
                  />
                  <Input
                    value={primaryThemeColor}
                    onChange={(e) => setPrimaryThemeColor(e.target.value)}
                    placeholder="#FF7619"
                    className="flex-1 bg-white/5 border-white/10 text-white placeholder:text-gray-500 h-12 rounded-xl focus:border-[#FF7619]"
                  />
                  <input
                    id="themeColor"
                    type="color"
                    value={secondaryThemeColor}
                    onChange={(e) => setSecondaryThemeColor(e.target.value)}
                    className="w-16 h-12 rounded-xl cursor-pointer bg-white/5 border border-white/10"
                    style={{ padding: '4px' }}
                  />
                  <Input
                    value={secondaryThemeColor}
                    onChange={(e) => setSecondaryThemeColor(e.target.value)}
                    placeholder="#000000ff"
                    className="flex-1 bg-white/5 border-white/10 text-white placeholder:text-gray-500 h-12 rounded-xl focus:border-[#FF7619]"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="logoUpload" className="text-gray-300 mb-2 block font-medium">
                  Logo Upload <span className="text-gray-500 text-sm">(Optional)</span>
                </Label>
                <div className="relative">
                  <Input
                    id="logoUpload"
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
                  setShowCreateModal(false);
                  setOrgName('');
                  setPrimaryThemeColor('#FF7619');
                  setSecondaryThemeColor("#000000ff")
                  setLogoFile(null);
                }}
                className="border-white/10 text-gray-400 hover:bg-white/10 hover:text-white h-12 px-6 rounded-xl"
              >
                Cancel
              </Button>
              <Button
                onClick={handleCreateOrg}
                disabled={!orgName.trim()}
                className="h-12 px-6 rounded-xl shadow-lg text-white font-semibold disabled:opacity-50"
                style={{
                  backgroundColor: '#FF7619',
                  boxShadow: '0 10px 15px -3px rgba(255, 118, 25, 0.3)'
                }}
              >
                <Plus className="w-4 h-4 mr-2" />
                Create Organization
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
  )
}

export default CreateOrg