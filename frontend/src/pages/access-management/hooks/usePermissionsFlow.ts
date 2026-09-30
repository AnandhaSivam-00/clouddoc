import {
    useEffect,
    useTransition,
    useCallback,
    useRef,
    useState
} from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';

import { toast } from '../../../components/ui/sonner';

import { useAppDispatch, useAppSelector } from '../../../hooks/redux-hooks';
import { authUser } from '../../../features/auth/authSlice';
import { setPermissionsFlowPersist, erasePermissionsFlowPersist, permissionsFlowPersist } from '../../../features/permissions/permissionsSlice';

import { getPermissionById, updatePermission, bulkGrantPermissions } from '../../../features/permissions/permissionsApi';

import { errorPermissionToastStyle, successPermissionToastStyle } from '../../../utils/toastBgColors';
import { FlowStateType } from '../types';


// Step Validation
function computeIsNextDisabled(state: FlowStateType, opt: string | null): boolean {
    switch(state.step) {
        case 1:
            // Must have at least one resource selected
            return !state.selectedResources || state.selectedResources.length === 0;
        case 2:
            // In single-edit mode step 2 is skipped entirely — never block it
            if(opt === 'single') return false;
            return !state.selectedUsers || state.selectedUsers.length === 0;
        case 3:
            // Must have at least one capability/action selected
            return !state.selectedCapabilities || state.selectedCapabilities.length === 0;
        case 4:
            // Submit step — let backend validate, don't block here - in backend i have a validation check, that takes care
            return false;
        default:
            return false;
    }
}

// Derive which step to start on based on opt + id:
// opt=single --> editing one permission; resource & user are fixed --> start at step 3
// opt=bulk + id --> resource is pre-seeded from the resource list view --> start at step 2
// otherwise --> fresh grant flow --> start at step 1
function deriveInitialStep(opt: string | null, id: string | null): number {
    if(opt === 'single') return 3;
    if(opt === 'bulk' && id) return 2;
    return 1;
}

// Hook
export function usePermissionsFlow() {
    const dispatch = useAppDispatch();
    const navigate = useNavigate();
    const currentUser = useAppSelector(authUser);

    const { data: persistData, isLoading } = useAppSelector(permissionsFlowPersist);

    const [searchParams] = useSearchParams();
    const opt = searchParams.get('opt'); // 'single' | 'bulk' | null
    const id  = searchParams.get('id'); // permissionId (single) | resourceId (bulk pre-seed)

    const isUpdateMode = opt === 'single';

    const [step, setStep] = useState<number>(() => deriveInitialStep(opt, id));
    const [isGranting, setIsGranting] = useState(false);
    const [isPreviewOpen, setIsPreviewOpen] = useState(false);
    const [isPending, startTransition] = useTransition();

    const initialLoadDoneRef = useRef(false);

    const flowState: FlowStateType = { ...persistData, step: step };

    const updateState = useCallback((partial: Partial<FlowStateType>) => {
        const { step: newStep, ...persistPartial } = partial;

        // Update local step state if provided
        if(newStep !== undefined) { setStep(newStep); }

        if(Object.keys(persistPartial).length > 0) {
            dispatch(setPermissionsFlowPersist({ ...persistData, ...persistPartial }));
        }
    }, [dispatch, persistData]);

    // Load data for edit mode (opt=single)
    useEffect(() => {
        if(initialLoadDoneRef.current) return;
        if(opt !== 'single' || !id) return;

        initialLoadDoneRef.current = true;

        dispatch(getPermissionById({ permissionId: id }))
            .unwrap()
            .then(() => { setStep(3); })
            .catch((err: any) => {
                toast.error(
                    err?.message ?? 'Failed to load permission data.',
                    errorPermissionToastStyle
                );
            });
    }, []);

    // Pre-seed resource for bulk mode with a pre-selected resource
    useEffect(() => {
        if(initialLoadDoneRef.current) return;
        if(opt !== 'bulk' || !id) return;

        initialLoadDoneRef.current = true;
    }, []);

    // Cleanup on unmount
    useEffect(() => {
        return () => { dispatch(erasePermissionsFlowPersist()); };
    }, []);

    // Navigation
    const TOTAL_STEPS = 4;
    const nextStep = useCallback(async () => {
        // Steps 1-3: advance forward
        if(step < TOTAL_STEPS) {
            let nextStepNum = step + 1;

            // In single-edit mode, step 2 (user selection) is read-only/skipped
            // because the user is already fixed from the loaded permission.
            // Jump from step 1 directly to step 3, and from step 3 to step 4.
            // (In practice we start at step 3 in single mode, so step+1 = 4 is correct.)
            if(isUpdateMode && step === 3) {
                nextStepNum = 4;
            }

            startTransition(() => setStep(nextStepNum));
            return;
        }

        // Step 4: Submit
        setIsGranting(true);

        try {
            if(isUpdateMode && id) {
                const result = await dispatch(updatePermission({
                    updates: {
                        permissionId: id,
                        actions: persistData.selectedCapabilities,
                        expireAt: persistData.expirationDate ? (persistData.expirationDate as any) : undefined,
                        override:   persistData.overrideParent,
                    }
                })).unwrap();

                toast.success(result.message, successPermissionToastStyle);
            } 
            else {
                const resource  = persistData.selectedResources[0];
                const users = persistData.selectedUsers;
                const actions = persistData.selectedCapabilities;
                const expireAt = persistData.expirationDate || undefined;
                const override = persistData.overrideParent;

                if(!resource || users.length === 0 || actions.length === 0) {
                    toast.error('Please complete all steps before granting.', errorPermissionToastStyle);
                    setIsGranting(false);
                    return;
                }

                const grants = users.map((user: any) => ({
                    userId: user._id,
                    resourceId: resource.resourceId,
                    resourceType: resource.resourceType as 'file' | 'folder',
                    actions,
                    ...(expireAt  && { expireAt }),
                    ...(override !== undefined && { override }),
                }));

                const result = await dispatch(bulkGrantPermissions({ grants })).unwrap();
                toast.success(result.message, successPermissionToastStyle);
            }

            navigate(`/${currentUser?.role}/access`, { replace: true });
        } 
        catch(err: any) {
            toast.error(err?.message ?? 'Operation failed. Please try again.', errorPermissionToastStyle);
        } 
        finally {
            setIsGranting(false);
        }
    }, [
        step,
        isUpdateMode,
        id,
        persistData,
        dispatch,
        navigate,
        currentUser,
        startTransition,
    ]);

    const prevStep = useCallback(() => {
        // Step 1 = Cancel, go back in history & also clear persist data
        if(step === 1) {
            dispatch(erasePermissionsFlowPersist());
            navigate(-1);
            return;
        }

        // In single-edit mode: back from step 4 --> step 3 (user step stays skipped)
        if(isUpdateMode && step === 4) {
            startTransition(() => setStep(3));
            return;
        }

        // In bulk mode with a pre-seeded resource, don't let user navigate
        // back past step 2 (step 1 resource is already fixed)
        if(opt === 'bulk' && id && step === 2) {
            return;
        }

        startTransition(() => setStep(prev => prev - 1));
    }, [step, isUpdateMode, opt, id, navigate, startTransition]);

    const isNextDisabled = computeIsNextDisabled(flowState, opt);

    return {
        flowState,
        isLoading,
        isPending,
        isGranting,
        isPreviewOpen,
        isUpdateMode,
        id,
        opt,
        isNextDisabled,
        setIsPreviewOpen,
        updateState,
        nextStep,
        prevStep,
        startTransition,
    };
}