import { useCallback, useState } from "react";
import { useDispatch, useSelector } from "react-redux";

import { useIsMobile } from "../components/ui/use-mobile";

import { AppDispatch } from "../store";

import { currentOrgId } from "../features/file-manager/fileManagerSelectors";
import { selectOrgName } from "../features/auth/authSlice";

import { createFile, createFolder, getMyResources, uploadFiles } from "../features/file-manager/fileManagerApi";
import { HomeSelectedResourceType } from "../pages/home-page/types";
import { toast } from "sonner";

export const useCreateResource = () => {
    const dispatch = useDispatch<AppDispatch>();
    const currentOrgName = useSelector(selectOrgName);
    const isMobile = useIsMobile();
    const selectorOrgId = useSelector(currentOrgId);

    const [createResourceModalOpen, setCreateResourceModalOpen] = useState<boolean>(false);
    const [fileType, setFileType] = useState<string>('docx');
    const [fileName, setFileName] = useState<string>('');
    const [folderName, setFolderName] = useState("");
    const [selectedResource, setSelectedResource] = useState<HomeSelectedResourceType>({
        resourceId: null,
        resourceName: null,
        resourceType: null,
        orgId: null,
    });
    const [alert, setAlert] = useState<string | null>(null);

    // ── orgId to use when calling the API (create inside folder) ──
    // Uses the folder's own orgId, falls back to user's orgId
    const resolveResourceOrgId = (resourceOrgId?: string | null): string | null => {
        return resourceOrgId ?? selectorOrgId ?? null;
    };

    /**
     * handleCreateFile
     * @param resourceId  - folder to create inside (defaults to selectedResource.resourceId)
     * @param homeOrgId   - current homepage filter orgId (used for refresh only, NOT for the API call)
     * @param onSuccess   - called immediately after create with the new file item, for instant UI update
     */
    const handleCreateFile = useCallback((
        resourceId: string | null = selectedResource.resourceId,
        homeOrgId: string | null = null,
        onSuccess?: (newItem: any) => void,
    ) => {
        if (!fileName.trim()) return;
        if (!resourceId) return;

        // ✅ Use the folder's own orgId for the API call — critical for super-admin
        const resourceOrgId = resolveResourceOrgId(selectedResource.orgId);

        console.log("Creating file:", fileName.trim(), "Resource ID:", resourceId, "Org ID:", resourceOrgId);

        dispatch(
            createFile({
                fileName: fileName.trim(),
                fileType,
                folderId: resourceId,
                orgId: resourceOrgId,
            })
        ).then((result: any) => {
            setFileName('');
            setFileType('docx');
            toast.success("File created successfully!");
            setCreateResourceModalOpen(false);

            // ✅ Instant UI update via callback before the refresh lands
            if (onSuccess && result?.payload?.data) {
                onSuccess(result.payload.data);
            }

            // ✅ Refresh with homeOrgId so the current filter is preserved
            dispatch(getMyResources({ orgId: homeOrgId }));
        });
    }, [fileName, fileType, selectedResource, dispatch, selectorOrgId]);

    /**
     * handleCreateFolder
     * @param resourceId     - parent folder to create inside
     * @param homeOrgId      - current homepage filter orgId (used for refresh only, NOT for create)
     * @param onSuccess      - called immediately after create with the new item, for instant UI update
     */
    const handleCreateFolder = useCallback((
        resourceId: string | null = selectedResource.resourceId,
        homeOrgId: string | null = null,
        onSuccess?: (newItem: any) => void,
    ) => {
        if (!folderName.trim()) return;

        // ✅ Use the folder's orgId for the API call
        const resourceOrgId = resolveResourceOrgId(selectedResource.orgId);

        console.log("Creating folder:", folderName.trim(), "Resource ID:", resourceId, "Org ID:", resourceOrgId);

        dispatch(
            createFolder({
                folderName: folderName.trim(),
                parentId: resourceId,
                orgId: resourceOrgId,
            })
        ).then((result: any) => {
            setFolderName('');
            toast.success("Folder created successfully!");
            setCreateResourceModalOpen(false);

            // ✅ Instant UI update via callback before refresh
            if (onSuccess && result?.payload?.data) {
                onSuccess(result.payload.data);
            }

            // ✅ Refresh uses homeOrgId (current filter), NOT the resource's orgId
            dispatch(getMyResources({ orgId: homeOrgId }));
        });
    }, [folderName, selectedResource, dispatch, selectorOrgId]);

    const handleResourceUpload = async (
        resourceId: string | null = selectedResource.resourceId,
        orgId: string | null,
        e: React.ChangeEvent<HTMLInputElement> | null,
        homeOrgId: string | null = null,
    ): Promise<void> => {
        if (!e || !e.target.files) return;

        const filteredFiles = e.target.files;
        if (!filteredFiles || filteredFiles.length === 0) return;

        const files = Array.from(filteredFiles);
        const isFolder = files.some(
            (file) => file.webkitRelativePath && file.webkitRelativePath !== ''
        );

        await dispatch(
            uploadFiles({
                files,
                folderId: resourceId,
                isFolder,
                orgId,  // orgId passed explicitly from caller (selectedResource.orgId)
            })
        ).then(() => {
            toast.success("Resource(s) uploaded successfully!");
            setCreateResourceModalOpen(false);
            // ✅ Refresh uses homeOrgId (current filter)
            dispatch(getMyResources({ orgId: homeOrgId }));
        }).catch((error: any) => {
            console.log("Error while uploading the resource ", error.message);
        });

        e.target.value = '';
    };

    return {
        dispatch,
        orgId: selectorOrgId,
        currentOrgName,
        isMobile,
        createResourceModalOpen,
        setCreateResourceModalOpen,
        selectedResource,
        setSelectedResource,
        fileType,
        setFileType,
        fileName,
        setFileName,
        folderName,
        setFolderName,
        handleCreateFile,
        handleCreateFolder,
        handleResourceUpload,
        alert,
        setAlert,
    };
};