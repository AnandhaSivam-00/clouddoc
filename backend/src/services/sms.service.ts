import { SendTransacSms } from "@getbrevo/brevo";
import { smsApiInstance, twilioClient } from "../config/sms.config";

export const sendSMS = async(content:SendTransacSms,retries = 3,delay = 1500)=>{
for(let i=0;i<retries;i++){
    try{
        await smsApiInstance().sendTransacSms(content)
        await new Promise((resolve)=> setTimeout(resolve,delay))
        return
    }
    catch(err:any){
         console.error(`SMS attempt ${i + 1} failed`, err);
         if (i === retries - 1) throw new Error(`Email sending failed after ${retries} retries`);
         await new Promise((resolve) => setTimeout(resolve, delay));
    }
}
}

export const sendSMSViaTwilio = (body:string,to:string)=>{
    let messageId =''
    if(!process.env.TWILIO_MESSAGING_SERVICE_SID){
        throw new Error("Messaging service sid is missing not loaded in env")
    }
    twilioClient().messages.create({
      messagingServiceSid: process.env.TWILIO_MESSAGING_SERVICE_SID,
      to,
      body
    })
    .then(message => messageId=message.sid)
    .catch(err => {throw new Error(err.message)})

    return messageId
}