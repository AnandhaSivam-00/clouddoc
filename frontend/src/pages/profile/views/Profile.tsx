import { useActionState, useState } from 'react'
import { z } from 'zod'
import { Camera, Check, Edit3, X } from 'lucide-react'

import { Button } from '../../../components/ui/button'
import { toast } from '../../../components/ui/sonner'
import { Label } from '../../../components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../components/ui/select'
import { Input } from '../../../components/ui/input'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../../components/ui/card'

import { useAppDispatch, useAppSelector } from '../../../hooks/redux-hooks'
import { authUser } from '../../../features/auth/authSlice'
import { updateProfile } from '../../../features/super-admin/profile/profileApi'

import PhoneNumberInput from '../../../components/PhoneNumberInput'
import { TITLES } from '../../user-management/modals/CreateUser'

import { FormState, ProfileFormDataType, profileFormSchema, zodFieldErrors } from '../../../services/zodValidation'

import { errorToastStyle, successToastStyle } from '../../../utils/toastBgColors'
import { allUnderscoreToSpace, captializeFirstLetter, getInitials } from '../../../utils/textFormattor'
import { CATEGORY_VALUES } from '../../../utils/enums/category.enums'


const Profile = () => {
    const user = useAppSelector(authUser);
    const dispatch = useAppDispatch();

    const currentOrgName = user?.role === "super-admin" ? user?.currentOrgName : user?.orgId

    const [isEditing, setIsEditing] = useState(false);

    const userFormAction = async (_prevState: FormState<ProfileFormDataType>, formValues: FormData): Promise<FormState<ProfileFormDataType>> => {
        const rawData = {
            title: formValues.get('title') as string,
            firstName: formValues.get('firstName') as string,
            lastName: formValues.get('lastName') as string,
            phoneNo: formValues.get('phoneNo') as string,
        }

        try {
            const parsedData = profileFormSchema.parse(rawData);

            const res = await dispatch(updateProfile({ userId: user?._id || user?.userId!, ...parsedData }))
            if (updateProfile.fulfilled.match(res)) {
                toast.success("Profile Updated", successToastStyle)
                setIsEditing(false)
                return { success: true }
            }
            if (updateProfile.rejected.match(res)) {
                toast.error(res.payload as string, errorToastStyle)
                return { success: false, message: res.payload as string }
            }

            return { success: true }
        }
        catch (error) {
            return zodFieldErrors<ProfileFormDataType>(error, rawData);
        }
    }

    const [state, formAction, isPending] = useActionState(userFormAction, { success: false });

    const handleCancelEdit = () => {
        setIsEditing(false);
        state.errors = undefined;
        state.formData = undefined;
    }

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" >
            <div className="lg:col-span-1">
                <Card className="relative bg-[#1a1a2e]/80 backdrop-blur-xl border-white/10 shadow-lg overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-br from-orange-500/10 to-pink-500/10 rounded-3xl blur-xl" />
                    <CardContent className="pt-6 relative space-y-6">
                        {/* Avatar */}
                        <div className="text-center">
                            <div className="relative inline-block mb-4">
                                <div
                                    className="w-24 h-24 rounded-2xl flex items-center justify-center text-white text-2xl font-bold shadow-lg"
                                    style={{ background: 'linear-gradient(135deg, #FF7619 0%, #FF1493 100%)' }}
                                >
                                    {getInitials(user?.firstName!)}
                                </div>
                                <button className="absolute bottom-0 right-0 w-8 h-8 bg-[#1a1a2e] rounded-lg flex items-center justify-center border border-white/10 hover:bg-white/10">
                                    <Camera className="w-4 h-4 text-gray-400" />
                                </button>
                            </div>
                            <p className="text-md font-bold text-white">{captializeFirstLetter(user?.role || '').replace('-', ' ')}</p>
                            <h2 className="text-lg font-bold text-white">{user?.title + ' ' + user?.firstName + ' ' + user?.lastName}</h2>
                            <p className="text-sm text-gray-400">{user?.email}</p>
                            <p className="text-sm text-gray-400">{user?.role === "super-admin" && currentOrgName}</p>
                        </div>
                    </CardContent>
                </Card>
            </div>

            <div className="lg:col-span-2">
                <Card className="relative bg-[#1a1a2e]/80 backdrop-blur-xl border-white/10 shadow-lg overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-purple-500/10 rounded-3xl blur-xl" />
                    <form
                        key={user?._id + (isEditing ? 'editing' : 'static')}
                        action={formAction}
                        className="relative"
                    >
                        <CardHeader className="flex flex-row items-start justify-between">
                            <div>
                                <CardTitle className="text-xl font-bold text-white">Personal Information</CardTitle>
                                <CardDescription className="text-sm text-gray-400">
                                    Manage your contact information and identity
                                </CardDescription>
                            </div>
                            <Button
                                type="button"
                                onClick={() => setIsEditing(!isEditing)}
                                variant="ghost"
                                className="h-9 px-4 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 border border-white/10"
                            >
                                <Edit3 className="w-4 h-4 mr-2" />
                                Edit
                            </Button>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            {/* Form */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-5">
                                <div>
                                    <Label htmlFor="title" className="text-gray-300 mb-2 block font-medium input-required">
                                        Title
                                    </Label>
                                    <Select name="title" defaultValue={state.formData?.title ?? user?.title} disabled={!isEditing} >
                                        <SelectTrigger className="bg-white/5 border-white/10 text-white h-12! rounded-xl focus:border-[#FF7619]">
                                            <SelectValue placeholder="Select title" />
                                        </SelectTrigger>
                                        <SelectContent className="bg-[#1a1a2e] border-white/10 text-white ">
                                            {TITLES.map((t) => (
                                                <SelectItem key={t} value={t}>{t}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    {state.errors?.title && <p className="text-red-400 text-[0.7rem] mt-1">{state.errors.title}</p>}
                                </div>

                                <div>
                                    <Label htmlFor="firstName" className="text-gray-300 mb-2 block font-medium input-required">
                                        First Name
                                    </Label>
                                    <Input
                                        id="firstName"
                                        name="firstName"
                                        defaultValue={state.formData?.firstName ?? user?.firstName}
                                        disabled={!isEditing}
                                        placeholder="Enter first name"
                                        className={`bg-white/5 border-white/10 text-white placeholder:text-gray-500 h-12 rounded-xl focus:border-[#FF7619] ${state.errors?.firstName ? 'input-error' : ''}`}
                                    />
                                    {state.errors?.firstName && <p className="text-red-400 text-[0.7rem] mt-1">{state.errors.firstName}</p>}
                                </div>

                                <div>
                                    <Label htmlFor="lastName" className="text-gray-300 mb-2 block font-medium input-required">
                                        Surname
                                    </Label>
                                    <Input
                                        id="lastName"
                                        name="lastName"
                                        defaultValue={state.formData?.lastName ?? user?.lastName}
                                        disabled={!isEditing}
                                        placeholder="Enter surname"
                                        className={`bg-white/5 border-white/10 text-white placeholder:text-gray-500 h-12 rounded-xl focus:border-[#FF7619] ${state.errors?.lastName ? 'input-error' : ''}`}
                                    />
                                    {state.errors?.lastName && <p className="text-red-400 text-[0.7rem] mt-1">{state.errors.lastName}</p>}
                                </div>

                                <div>
                                    <Label htmlFor="email" className="text-gray-300 mb-2 block font-medium">
                                        Primary Email
                                    </Label>
                                    <Input
                                        id="email"
                                        name="email"
                                        value={user?.email}
                                        disabled={true}
                                        className="bg-[#0f0f1a] border-white/10 text-white h-11 rounded-lg cursor-not-allowed!"
                                    />
                                </div>

                                {user?.role !== 'super-admin' && (
                                    <>
                                        <div>
                                            <Label htmlFor="category" className="text-gray-300 mb-2 block font-medium">
                                                Category
                                            </Label>
                                            <Select name="category" defaultValue={user?.category} disabled={true}>
                                                <SelectTrigger className="bg-[#0f0f1a] border-white/10 text-white h-11! rounded-xl focus:border-[#FF7619]">
                                                    <SelectValue placeholder="Select Category" />
                                                </SelectTrigger>
                                                <SelectContent className="bg-[#1a1a2e] border-white/10 text-white">
                                                    {CATEGORY_VALUES.map((cat) => (
                                                        <SelectItem key={cat} value={cat}>{allUnderscoreToSpace(cat)}</SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>

                                        <div>
                                            <Label htmlFor="position" className="text-gray-300 mb-2 block font-medium">
                                                Position
                                            </Label>
                                            <Input
                                                id="position"
                                                name="position"
                                                defaultValue={user?.position}
                                                disabled={true}
                                                className="bg-[#0f0f1a] border-white/10 text-white h-11 rounded-lg"
                                            />
                                        </div>
                                    </>
                                )}
                                <div className='text-gray-500'>
                                    <PhoneNumberInput
                                        name="phoneNo"
                                        defaultValue={state.formData?.phoneNo ?? user?.phoneNo}
                                        disable={!isEditing}
                                        error={state.errors?.phoneNo} />
                                </div>
                            </div>

                            {/* Actions */}
                            {isEditing && (
                                <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
                                    <Button
                                        type="button"
                                        onClick={handleCancelEdit}
                                        variant="outline"
                                        className="border-white/10 text-gray-300 hover:bg-white/10 cursor-pointer"
                                    >
                                        <X className="w-4 h-4 mr-2" />
                                        Cancel
                                    </Button>
                                    <Button
                                        type="submit"
                                        disabled={isPending}
                                        className="text-white font-medium cursor-pointer"
                                        style={{ backgroundColor: '#FF7619' }}
                                    >
                                        {isPending ? ("Saving...") : (
                                            <>
                                                <Check className="w-4 h-4 mr-2" />
                                                Save Changes
                                            </>
                                        )}
                                    </Button>
                                </div>
                            )}
                        </CardContent>
                    </form>
                </Card>
            </div>

        </div>
    )
}

export default Profile