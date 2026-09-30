import {describe,expect,it} from "@jest/globals"
import mongoose from "mongoose";
import request from "supertest";
import app from "../../src/app";

describe("Folder Creation",()=>{
    it("should return 200",async()=>{
        const userId= new mongoose.Types.ObjectId()

        const res = await request(app).post("/api/v1/folder/create").send({
            folderName:"Test Folder"
        }).expect(201)
        expect(res.body.data.folderName).toBe("Test Folder")
    })
})