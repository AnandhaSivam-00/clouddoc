import React, { useActionState, useState } from 'react'
import { Edit2 } from 'lucide-react';

import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../../../components/ui/dialog';
import { Label } from '../../../components/ui/label';
import { Input } from '../../../components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../components/ui/select';
import { Button } from '../../../components/ui/button';
import { toast } from '../../../components/ui/sonner';

import PhoneNumberInput from '../../../components/PhoneNumberInput';

import { useAppDispatch } from '../../../hooks/redux-hooks';

import { Admin } from '../../../features/super-admin/admin/adminTypes';
import { Organisation } from '../../../features/super-admin/organisation/organisationTypes';
import { editAdmin } from '../../../features/super-admin/admin/adminApi';

import { AdminFormDataType, adminFormSchema, FormState, zodFieldErrors } from '../../../services/zodValidation';

import { errorToastStyle, successToastStyle } from '../../../utils/toastBgColors';
import { ADMIN_EXCLUDED_CATEGORIES, CATEGORY_VALUES } from '../../../utils/category.enums';
import { allUnderscoreToSpace } from '../../../utils/textFormattor';

type EditAdminProps = {
    setSelectedAdmin: React.Dispatch<React.SetStateAction<Admin | null>>,
    showEditModal: boolean
    setShowEditModal: React.Dispatch<React.SetStateAction<boolean>>,
    selectedAdmin: Admin | null,
    organisations: Organisation[]
}

const TITLES = ['Mr', 'Ms', 'Mrs', 'Dr', 'Prof'];

const EditAdmin = (props: EditAdminProps) => {
    const { setSelectedAdmin, setShowEditModal, showEditModal, selectedAdmin, organisations } = props
    const [watchedRole, setWatchedRole] = useState(selectedAdmin?.role ?? "admin")

    const dispatch = useAppDispatch()

    const updateStatesToEmpty = () => {
        setShowEditModal(false);
        setSelectedAdmin(null)
        setWatchedRole("admin") 
        state.errors = undefined
        state.formData = undefined;
    }
    const editAdminAction = async (prevState: FormState<AdminFormDataType>, formValues: FormData): Promise<FormState<AdminFormDataType>> => {
       if (!selectedAdmin?._id) {
        return { success: false };
    }
        const currentOrgId = (prevState.formData?.orgId ?? selectedAdmin?.orgId) as string;
        const orgIdValue = formValues.getAll('orgId').find(id => id && id !== currentOrgId) ?? currentOrgId as string;

        const rawData = {
            title: formValues.get('title') as string,
            firstName: formValues.get('firstName') as string,
            lastName: formValues.get('lastName') as string,
            position: formValues.get('position') as string,
            category: formValues.get('category') as string,
            email: formValues.get('email') as string,
            phoneNo: formValues.get('phoneNo') as string,
            orgId: orgIdValue,
            role: formValues.get('role') as string,
        }

        try {
            const parsedData = adminFormSchema.parse(rawData);

            const updatedUser = await dispatch(editAdmin({
                id: selectedAdmin?._id!,
                ...parsedData
            }));

            if (editAdmin.fulfilled.match(updatedUser)) {
                toast.success(updatedUser.payload.message, successToastStyle);
                updateStatesToEmpty()
                return { success: true };
            }
            if (editAdmin.rejected.match(updatedUser)) {
                toast.error(updatedUser.payload, errorToastStyle);
                return { success: false, message: updatedUser.payload as string };
            }

            return { success: true }
        }
        catch (error) {
            return zodFieldErrors<AdminFormDataType>(error, rawData as AdminFormDataType);
        }
    }

    const [state, formAction, isPending] = useActionState(editAdminAction, { success: false });

    return (
        <Dialog open={showEditModal} onOpenChange={updateStatesToEmpty}>
            <DialogContent className="bg-[#1a1a2e] border-white/10 text-white [&::-webkit-scrollbar]:hidden [scrollbar-width:none]">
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
                        Edit Admin
                    </DialogTitle>
                    <DialogDescription className="text-gray-400 mt-2 text-start">
                        Update administrator information
                    </DialogDescription>
                </DialogHeader>

                <form
                    action={formAction}
                    className="py-4 overflow-y-auto mt-5"
                >
                    <div className='grid grid-cols-12 sm:grid-cols-15 gap-3 mb-5'>
                        <div className='col-span-6 sm:col-span-3'>
                            <Label htmlFor="title" className="text-gray-300 mb-2 block font-medium input-required">
                                Title
                            </Label>
                            <Select defaultValue={state.formData?.title ?? selectedAdmin?.title} name='title'>
                                <SelectTrigger className="bg-white/5 border-white/10 text-white h-12! rounded-xl focus:border-[#FF7619]">
                                    <SelectValue placeholder="Select" />
                                </SelectTrigger>
                                <SelectContent className="bg-[#1a1a2e] border-white/10 text-white">
                                    {TITLES.map((t) => (
                                        <SelectItem key={t} value={t}>{t}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            {state.errors?.title && (<p className='text-red-400 text-[0.7rem] mt-1'>{state.errors?.title}</p>)}
                        </div>

                        <div className="col-span-6 sm:hidden">
                            <Label htmlFor="orgId" className="text-gray-300 mb-2 block font-medium input-required">
                                Organisation
                            </Label>
                            <Select defaultValue={state.formData?.orgId ?? selectedAdmin?.orgId} name='orgId'>
                                <SelectTrigger className={`bg-white/5 border-white/10 text-gray-500 h-12! rounded-xl focus:border-[#FF7619] ${state.errors?.orgId ? 'input-error' : ''}`}>
                                    <SelectValue placeholder="Select Organisation" />
                                </SelectTrigger>

                                <SelectContent className="bg-[#1a1a2e] border-white/10 text-white">
                                    {organisations.map((org) => (
                                        <SelectItem key={org._id} value={String(org._id)}>
                                            {org.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            {state.errors?.orgId && (<p className='text-red-400 text-[0.7rem] mt-1'>{state.errors?.orgId}</p>)}
                        </div>

                        <div className='col-span-full sm:col-span-6'>
                            <Label htmlFor="firstName" className="text-gray-300 mb-2 block font-medium input-required">
                                First Name
                            </Label>
                            <Input
                                id="firstName"
                                name='firstName'
                                defaultValue={state.formData?.firstName ?? selectedAdmin?.firstName}
                                placeholder="Enter first name"
                                className={`bg-white/5 border-white/10 text-white placeholder:text-gray-500 h-12 rounded-xl focus:border-[#FF7619] ${state.errors?.firstName ? 'input-error' : ''}`}
                            />
                            {state.errors?.firstName && (<p className='text-red-400 text-[0.7rem] mt-1'>{state.errors?.firstName}</p>)}
                        </div>

                        <div className='col-span-full sm:col-span-6'>
                            <Label htmlFor="lastName" className="text-gray-300 mb-2 block font-medium input-required">
                                Surname
                            </Label>
                            <Input
                                id="lastName"
                                name='lastName'
                                defaultValue={state.formData?.lastName ?? selectedAdmin?.lastName}
                                placeholder="Enter surname"
                                className={`bg-white/5 border-white/10 text-white placeholder:text-gray-500 h-12 rounded-xl focus:border-[#FF7619] ${state.errors?.lastName ? 'input-error' : ''}`}
                            />
                            {state.errors?.lastName && (<p className='text-red-400 text-[0.7rem] mt-1'>{state.errors?.lastName}</p>)}
                        </div>
                    </div>

                    <div className='grid grid-rows-auto sm:grid-cols-12 gap-3 mb-5'>
                        <div className='col-span-full sm:col-span-8'>
                            <Label htmlFor="email" className="text-gray-300 mb-2 block font-medium input-required">
                                Email Address
                            </Label>
                            <Input
                                id="email"
                                name="email"
                                type="email"
                                defaultValue={state.formData?.email ?? selectedAdmin?.email}
                                placeholder="admin@company.com"
                                className={`bg-white/5 border-white/10 text-white placeholder:text-gray-500 h-12 rounded-xl focus:border-[#FF7619] ${state.errors?.email ? 'input-error' : ''}`}
                            />
                            {state.errors?.email && (<p className='text-red-400 text-[0.7rem] mt-1'>{state.errors?.email}</p>)}
                        </div>

                        <div className="hidden sm:inline! col-span-full sm:col-span-4 mb-0!">
                            <Label htmlFor="orgId" className="text-gray-300 mb-2 block font-medium input-required">
                                Organisation
                            </Label>
                            <Select defaultValue={state.formData?.orgId ?? selectedAdmin?.orgId} name='orgId'>
                                <SelectTrigger className={`bg-white/5 border-white/10 text-gray-500 h-12! rounded-xl focus:border-[#FF7619] ${state.errors?.orgId ? 'input-error' : ''}`}>
                                    <SelectValue placeholder="Select" />
                                </SelectTrigger>

                                <SelectContent className="bg-[#1a1a2e] border-white/10 text-white">
                                    {organisations.map((org) => (
                                        <SelectItem key={org._id} value={String(org._id)}>
                                            {org.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            {state.errors?.orgId && (<p className='text-red-400 text-[0.7rem] mt-1'>{state.errors?.orgId}</p>)}
                        </div>
                    </div>

                    <div className='grid grid-rows-auto sm:grid-cols-12 gap-3 mb-5'>
                        <div className='col-span-full sm:col-span-3'>
                            <Label htmlFor="role" className="text-gray-300 mb-2 block font-medium">
                                Role
                            </Label>
                            <Select
                                defaultValue={state.formData?.role ?? selectedAdmin?.role}
                                name='role'
                                onValueChange={(val) => setWatchedRole(val)}
                            >
                                <SelectTrigger className="bg-white/5 border-white/10 text-white h-12! rounded-xl focus:border-[#FF7619]">
                                    <SelectValue placeholder="Select" />
                                </SelectTrigger>
                                <SelectContent className="bg-[#1a1a2e] border-white/10 text-white">
                                    <SelectItem value="admin">Admin</SelectItem>
                                    <SelectItem value="user">User</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className='col-span-full sm:col-span-9'>
                            <PhoneNumberInput name='phoneNo' value={state.formData?.phoneNo ?? selectedAdmin?.phoneNo} error={state.errors?.phoneNo} />
                        </div>
                    </div>

                    <div className='grid grid-rows-auto sm:grid-cols-12 gap-3 mb-5'>
                        <div className='col-span-full sm:col-span-5'>
                            <Label htmlFor="category" className="text-gray-300 mb-2 block font-medium input-required">
                                Category
                            </Label>
                            <Select defaultValue={state.formData?.category ?? selectedAdmin?.category} name='category'>
                                <SelectTrigger className="bg-white/5 border-white/10 text-white h-12! rounded-xl focus:border-[#FF7619]">
                                    <SelectValue placeholder="Select" />
                                </SelectTrigger>
                                <SelectContent className="bg-[#1a1a2e] border-white/10 text-white">
                                    {(watchedRole === "user"
                                        ? CATEGORY_VALUES
                                        : CATEGORY_VALUES.filter((p) => !ADMIN_EXCLUDED_CATEGORIES.includes(p))
                                    ).map((cat) => (
                                        <SelectItem key={cat} value={cat}>{allUnderscoreToSpace(cat)}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            {state.errors?.category && (<p className='text-red-400 text-[0.7rem] mt-1'>{state.errors?.category}</p>)}
                        </div>
                        <div className='col-span-full sm:col-span-7'>
                            <Label htmlFor="position" className="text-gray-300 mb-2 block font-medium">
                                Position
                            </Label>
                            <Input
                                id="position"
                                name='position'
                                defaultValue={state.formData?.position ?? selectedAdmin?.position}
                                placeholder="Edit your org position"
                                className={`bg-white/5 border-white/10 text-white placeholder:text-gray-500 h-12 rounded-xl focus:border-[#FF7619] ${state.errors?.position ? 'input-error' : ''}`}
                            />
                            {state.errors?.position && (<p className='text-red-400 text-[0.7rem] mt-1'>{state.errors?.position}</p>)}
                        </div>
                    </div>

                    <DialogFooter className="gap-2 mt-4">
                        <Button
                            variant="outline"
                            onClick={updateStatesToEmpty}
                            className="border-white/10 text-gray-400 hover:bg-white/10 hover:text-white h-12 px-6 rounded-xl cursor-pointer"
                        >
                            Cancel
                        </Button>
                        <Button
                            type='submit'
                            className="h-12 px-6 rounded-xl shadow-lg text-white font-semibold cursor-pointer"
                            style={{
                                backgroundColor: '#FF7619',
                                boxShadow: '0 10px 15px -3px rgba(255, 118, 25, 0.3)'
                            }}
                            disabled={isPending}
                        >
                            {isPending ? "" : <Edit2 className="w-4 h-4 mr-2" />}
                            {isPending ? "Saving Changes..." : "Save Changes"}
                        </Button>
                    </DialogFooter>
                </form>

            </DialogContent>
        </Dialog>
    )
}

export default EditAdmin