import { sendEmailToSandbox, sendMail } from "../services/email.service";
import { MailContentType } from "../services/types";

let emailQueue: MailContentType[] = []; 
let isProcessing = false;
export const pushToEmailQueue = (content: MailContentType) => {
    emailQueue.push(content);
    processQueue();
}

const processQueue = async () => {
   if (isProcessing || emailQueue.length === 0) {
       return;
   }
    isProcessing = true;
    const job = emailQueue.shift();

    if (!job) {
        isProcessing = false;
        return;
    }
    try{
        if(process.env.NODE_ENV === 'dev' && process.env.EMAIL_SANDBOX === 'true') {
          // job.headers = { 'X-Sib-Sandbox': 'drop' }
          await sendEmailToSandbox(job);
        }
        else {
          await sendMail(job);
        }
    }
    catch (err) {
    console.error("Email permanently failed:", err);
  } finally {
    isProcessing = false;
    processQueue();
  }
}