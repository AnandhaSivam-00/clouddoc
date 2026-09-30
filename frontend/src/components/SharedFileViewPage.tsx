import { useEffect } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useAppDispatch } from '../hooks/redux-hooks'
import { getSharedFile } from '../features/super-admin/file_share/file.shareApi'
import { toast } from './ui/sonner'
import { errorToastStyle } from '../utils/toastBgColors'

const SharedFileViewPage = () => {
    const { fileId } = useParams()
    const [searchParams] = useSearchParams()
    const token = searchParams.get("token")
    const dispatch = useAppDispatch()

    const navigate = useNavigate()

    useEffect(() => {
        const getFileDetails = async () => {
            const data = { fileId: fileId!, token: token! }
            const res = await dispatch(getSharedFile(data))

            if (getSharedFile.fulfilled.match(res)) {
                navigate(`/file-view/${fileId}`, { state: { fileName: res.payload.fileName, documentType: res.payload.documentType, sharedFile: true } })
            }
            if (getSharedFile.rejected.match(res)) {
                toast.error("failed to fetch file details", errorToastStyle)
            }
        }
        getFileDetails()
    }, [])

    return (
       <></>
    )
}

export default SharedFileViewPage