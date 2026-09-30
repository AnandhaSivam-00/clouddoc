import * as Brevo from "@getbrevo/brevo"
import * as Twilio from "twilio"

import dotenv from "dotenv"
dotenv.config()

export const smsApiInstance = () => {
    const smsInstance = new Brevo.TransactionalSMSApi()

    if (!process.env.BREVO_SMS_KEY) {
        throw new Error("BREVO_API_KEY is missing in environment variables");
    }

    smsInstance.setApiKey(
        Brevo.TransactionalSMSApiApiKeys.apiKey,
        process.env.BREVO_SMS_KEY
    )
    return smsInstance
}
export const twilioClient = () => {
    if(!process.env.TWILIO_AUTH_TOKEN || !process.env.TWILIO_ACCOUNT_SID){
         throw new Error("Twilio Keys are missing in environment variables");
    }
    const client =  Twilio.default(process.env.TWILIO_ACCOUNT_SID,process.env.TWILIO_AUTH_TOKEN)

    return client
}

