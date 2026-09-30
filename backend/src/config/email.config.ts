import * as Brevo from "@getbrevo/brevo";
import { MailtrapClient } from "mailtrap";
import dotenv from "dotenv";


dotenv.config();

export const apiInstance = () => {
  const brevoInstance = new Brevo.TransactionalEmailsApi();
  
  if (!process.env.BREVO_API_KEY) {
    throw new Error("BREVO_API_KEY is missing in environment variables");
  }
  
  brevoInstance.setApiKey(
    Brevo.TransactionalEmailsApiApiKeys.apiKey,
    process.env.BREVO_API_KEY
  );

  return brevoInstance
}

export const mailtrapInstance = () => {
  if(!process.env.MAILTRAP_API_KEY) {
    throw new Error("MAILTRAP_API_KEY is missing in environment variables");
  }

  const isSandbox = process.env.EMAIL_SANDBOX === "true"

  return new MailtrapClient({
    token: process.env.MAILTRAP_API_KEY,
    sandbox: isSandbox,
    testInboxId: Number(process.env.MAILTRAP_INBOX_ID)
  });
}

