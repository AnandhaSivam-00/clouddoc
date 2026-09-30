import { Types } from "mongoose";
import mongoose from "mongoose";
import { Folder } from "../models/folder.model";

export const updateFolderSize = async (
  folderId: Types.ObjectId,
  sizeDelta: number,
  session?: mongoose.ClientSession
): Promise<any> => {
  if (!folderId || sizeDelta === 0) return;

  const folder = await Folder.findById(folderId)
    .select("path")
    .session(session ?? null);

  if (!folder) return;

  const affectedFolders = [
    folderId,
    ...(folder.path ?? [])
  ];

  await Folder.updateMany(
  { _id: { $in: affectedFolders } },
  { $inc: { size: sizeDelta } },
  session ? { session } : undefined
);

};
