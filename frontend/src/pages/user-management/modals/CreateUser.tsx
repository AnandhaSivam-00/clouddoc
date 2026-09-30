import React, { useActionState } from 'react'
import { UserPlus } from 'lucide-react';

import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../../../components/ui/dialog';
import { Label } from '../../../components/ui/label';
import { Input } from '../../../components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../components/ui/select';
import { Button } from '../../../components/ui/button';
import { toast } from '../../../components/ui/sonner';

import PhoneNumberInput from '../../../components/PhoneNumberInput';

import { useAppDispatch, useAppSelector } from '../../../hooks/redux-hooks';

import { CATEGORY_VALUES, INTERNAL_CATEGORIES } from '../../../utils/enums/category.enums';
import { Organisation } from '../../../features/super-admin/organisation/organisationTypes';
import { createUser } from '../../../features/super-admin/user/userApi';
import { authUser } from '../../../features/auth/authSlice';

import { UserFormDataType, userFormSchema, FormState, zodFieldErrors } from '../../../services/zodValidation';

import { errorToastStyle, successToastStyle } from '../../../utils/toastBgColors';
import { allUnderscoreToSpace } from '../../../utils/textFormattor';

type CreateUserProps = {
    showAddModal: boolean
    setShowAddModal: React.Dispatch<React.SetStateAction<boolean>>,
    organisations: Organisation[],
    setUserType: React.Dispatch<React.SetStateAction<"internal" | "external">>
}

export const TITLES = ['Mr', 'Ms', 'Mrs', 'Dr', 'Prof'];

const CreateUser = (props: CreateUserProps) => {
    const { setShowAddModal, showAddModal, organisations, setUserType } = props

    const dispatch = useAppDispatch()
    const currentUser = useAppSelector(authUser)

    const updateStatesToEmpty = () => {
        setShowAddModal(false);
        state.errors = undefined;
        state.formData = undefined;
    }

    const createUserAction = async (_prevState: FormState<UserFormDataType>, formValues: FormData): Promise<FormState<UserFormDataType>> => {
        const orgIdValue = formValues.getAll('orgId').find(id => id && id !== "") as string;
        const rawData = {
            title: formValues.get('title') as string,
            firstName: formValues.get('firstName') as string,
            lastName: formValues.get('lastName') as string,
            email: formValues.get('email') as string,
            phoneNo: formValues.get('phoneNo') as string,
            orgId: (currentUser?.role === 'super-admin' ? orgIdValue : currentUser?.orgId) as string,
            category: formValues.get('category') as string,
            position: formValues.get('position') as string
        }

        try {
            const parsedData = userFormSchema.parse(rawData);

            const newUser = await dispatch(createUser({
                ...parsedData,
                role: "user"
            }));

            if(createUser.fulfilled.match(newUser)) {
                const payload = {
                    ...newUser.payload,
                    category: newUser.payload.data.category ?? parsedData.category,
                    isActive: newUser.payload.data.isActive ?? true,
                };

                const createdUserType = INTERNAL_CATEGORIES.includes(payload.category)
                    ? 'internal'
                    : 'external';

                setUserType(createdUserType);
                toast.success(newUser.payload.message, successToastStyle);
                updateStatesToEmpty();
                return { success: true };
            }
            if(createUser.rejected.match(newUser)) {
                toast.error(newUser.payload, errorToastStyle);
                return { success: false, message: newUser.payload as string };
            }

            return { success: true }
        }
        catch(error) {
            return zodFieldErrors<UserFormDataType>(error, rawData);
        }
    }

    const [state, formAction, isPending] = useActionState(createUserAction, { success: false });

    return (
        <Dialog open={showAddModal} onOpenChange={updateStatesToEmpty}>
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
                            <UserPlus className="w-5 h-5 text-white" />
                        </div>
                        Add New User
                    </DialogTitle>
                    <DialogDescription className="text-gray-400 mt-2 text-start">
                        Create a new user account. A password will be auto-generated and sent via email.
                    </DialogDescription>
                </DialogHeader>

                <form 
                    action={formAction}
                    className="py-4 mt-5"
                >
                    <div className='grid grid-cols-12 sm:grid-cols-15 gap-3 mb-5'>
                        <div className='col-span-6 sm:col-span-3'>
                            <Label htmlFor="title" className="text-gray-300 mb-2 block font-medium input-required">
                                Title
                            </Label>
                            <Select name='title' defaultValue={state.formData?.title}>
                                <SelectTrigger className={`bg-white/5 border-white/10 text-white h-12! rounded-xl focus:border-[#FF7619] ${state.errors?.title ? 'input-error' : ''}`}>
                                    <SelectValue placeholder="Select title" />
                                </SelectTrigger>
                                <SelectContent className="bg-[#1a1a2e] border-white/10 text-white">
                                    {TITLES.map((t) => (
                                        <SelectItem key={t} value={t}>{t}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            {state.errors?.title && (<p className='text-red-400 text-[0.7rem] mt-1'>{state.errors?.title}</p>)}
                        </div>

                        {currentUser?.role === "super-admin" && (
                            <div className="col-span-6 sm:hidden">
                                <Label htmlFor="orgId" className="text-gray-300 mb-2 block font-medium input-required">
                                    Organisation
                                </Label>
                                <Select name='orgId' defaultValue={state.formData?.orgId}>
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
                        )}

                        <div className='col-span-full sm:col-span-6'>
                            <Label htmlFor="firstName" className="text-gray-300 mb-2 block font-medium input-required">
                                First Name
                            </Label>
                            <Input
                                id="firstName"
                                name='firstName'
                                defaultValue={state.formData?.firstName}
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
                                defaultValue={state.formData?.lastName}
                                placeholder="Enter surname"
                                className={`bg-white/5 border-white/10 text-white placeholder:text-gray-500 h-12 rounded-xl focus:border-[#FF7619] ${state.errors?.lastName ? 'input-error' : ''}`}
                            />
                            {state.errors?.lastName && (<p className='text-red-400 text-[0.7rem] mt-1'>{state.errors?.lastName}</p>)}
                        </div>
                    </div>

                    <div className='grid grid-rows-auto sm:grid-cols-12 gap-3 mb-5'>
                        <div className={`col-span-full ${currentUser?.role === 'super-admin' ? 'sm:col-span-6' : ''}`}>
                            <Label htmlFor="email" className="text-gray-300 mb-2 block font-medium input-required">
                                Email Address
                            </Label>
                            <Input
                                id="email"
                                name="email"
                                type="email"
                                defaultValue={state.formData?.email}
                                placeholder="user@company.com"
                                className={`bg-white/5 border-white/10 text-white placeholder:text-gray-500 h-12 rounded-xl focus:border-[#FF7619] ${state.errors?.email ? 'input-error' : ''}`}
                            />
                            {state.errors?.email && (<p className='text-red-400 text-[0.7rem] mt-1'>{state.errors?.email}</p>)}
                        </div>

                        {currentUser?.role === "super-admin" && (
                            <div className="hidden sm:inline! col-span-full sm:col-span-6">
                                <Label htmlFor="orgId" className="text-gray-300 mb-2 block font-medium input-required">
                                    Organisation
                                </Label>
                                <Select name='orgId' defaultValue={state.formData?.orgId}>
                                    <SelectTrigger className={`bg-white/5 border-white/10 text-gray-500 h-12! rounded-xl focus:border-[#FF7619] mb-0! ${state.errors?.orgId ? 'input-error' : ''}`}>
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
                        )}
                    </div>
                    
                    <div className='mb-5'>
                        <PhoneNumberInput name='phoneNo' error={state.errors?.phoneNo} defaultValue={state.formData?.phoneNo} />
                    </div>

                    <div className='grid grid-rows-auto sm:grid-cols-12 gap-3 mb-5'>
                        <div className='col-span-full sm:col-span-4'>
                            <Label htmlFor="category" className="text-gray-300 mb-2 block font-medium input-required">
                                Category
                            </Label>
                            <Select name='category' defaultValue={state.formData?.category}>
                                <SelectTrigger className={`bg-white/5 border-white/10 text-white h-12! rounded-xl focus:border-[#FF7619] ${state.errors?.category ? 'input-error' : ''}`}>
                                    <SelectValue placeholder="Select Position" />
                                </SelectTrigger>
                                <SelectContent className="bg-[#1a1a2e] border-white/10 text-white">
                                    {CATEGORY_VALUES.map((cat) => (
                                        <SelectItem key={cat} value={cat}>{allUnderscoreToSpace(cat)}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            {state.errors?.category && (<p className='text-red-400 text-[0.7rem] mt-1'>{state.errors?.category}</p>)}
                        </div>
                        <div className='col-span-full sm:col-span-8'>
                            <Label htmlFor="position" className="text-gray-300 mb-2 block font-medium">
                                Position
                            </Label>
                            <Input
                                id="position"
                                name='position'
                                defaultValue={state.formData?.position}
                                placeholder="Enter your org position"
                                className={`bg-white/5 border-white/10 text-white placeholder:text-gray-500 h-12 rounded-xl focus:border-[#FF7619] ${state.errors?.position ? 'input-error' : ''}`}
                            />
                            {state.errors?.position && (<p className='text-red-400 text-[0.7rem] mt-1'>{state.errors.position}</p>)}
                        </div>
                    </div>

                    <DialogFooter className="gap-2 mt-4">
                        <Button
                            variant="outline"
                            onClick={updateStatesToEmpty}
                            type="button"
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
                            {isPending ? "" : <UserPlus className="w-4 h-4 mr-2" />}
                            {isPending ? "Adding User..." : "Add User"}
                        </Button>
                    </DialogFooter>
                </form>

            </DialogContent>
        </Dialog>
    )
}

export default CreateUser