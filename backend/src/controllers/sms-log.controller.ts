import { Response,Request } from "express";
import { twilioClient } from "../config/sms.config";

// Filters for message list
    // 1. limit,
    // 2. from,
    // 3. to,
    // 4. dateSent,
    // 5. dateSentBefore,
    // 6. dateSentAfter


export const listMessage = async(req:Request,res:Response)=>{
    const messages = await twilioClient().messages.list({limit:20})
    res.send(messages)
}