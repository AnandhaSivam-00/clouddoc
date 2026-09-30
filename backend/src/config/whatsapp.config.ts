import * as Brevo from "@getbrevo/brevo"
import dotenv from "dotenv"

dotenv.config()

export const whatsappApiInstance = () => {
    const whatsappInstance = new Brevo.TransactionalWhatsAppApi()
    if (!process.env.BREVO_SMS_KEY ) {
        throw new Error("BREVO_API_KEY is missing in environment variables");
    }
    whatsappInstance.setApiKey(
        Brevo.TransactionalWhatsAppApiApiKeys.apiKey,
        process.env.BREVO_SMS_KEY 
    )
    return whatsappInstance
}