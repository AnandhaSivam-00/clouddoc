import { FileItem } from "../../../components/FileShareDemo"
import { SharedFileItem } from "../../sharedwithme/sharedWithMeTypes"

export type SharedFileType = {
    file:FileItem | SharedFileItem,
    users: 
        { _id: string, email: string, permission: "VIEW" | "EDIT" |null, expiresAt: Date | undefined, name: string, orgId:string }[]
    
}
export interface SharedFileState {
    sharedFile: SharedFileType[],
    loading:boolean,
    error: string | null
}