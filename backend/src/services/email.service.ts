import { Types } from "mongoose";
import { apiInstance, mailtrapInstance } from "../config/email.config"
import { logger } from "../config/logger.config";
import { FileSchemaType } from "../models/types";
import { pushToEmailQueue } from "../queues/email.queue";
import { MailContentType } from "./types";

import { getOtpTemplate } from "../utils/emailtemplates/otpTemplate";
import { getWelcomeUserTemplate } from "../utils/emailtemplates/welcomeUserTemplate";
import { getPolicyShareTemplate } from "../utils/emailtemplates/policyShareTemplate";
import { getFileShareTemplate } from "../utils/emailtemplates/fileShareTemplate";
import { getPasswordResetTemplate } from "../utils/emailtemplates/passwordResetTemplate";

export const sendMail = async (content: MailContentType, retries = 3, delay = 1500): Promise<any> => {
  for (let i = 0; i < retries; i++) {
    try {
      await apiInstance().sendTransacEmail(content);
      await new Promise((resolve) => setTimeout(resolve, delay));
      return;
    } catch (err: any) {
      console.error(`Email attempt ${i + 1} failed`, err);
      if (i === retries - 1) throw new Error(`Email sending failed after ${retries} retries`);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
};

export const sendEmailToSandbox = async (content: MailContentType): Promise<any> => {
  
  return new Promise(async (resolve, reject) => {
    await new Promise(resolve => setTimeout(resolve, 2000))
    
    try {
      // await mailtrapInstance().send({
      //   from: content.sender,
      //   to: [{ email: content.to[0]?.email ? content.to[0]?.email : '' }],
      //   subject: content.subject,
      //   html: content.htmlContent,
      //   headers: content.headers
      // })
  
      logger.warn('Sandbox email sended...');
      resolve(true);
    }
    catch(error: any) {
      logger.error('Error while sending sandboxed email', error?.response?.statusText);
      reject(error?.response?.statusText);
    }
  })
}

export const sendOtpEmail = async (user: { email: string, name: string }, otp: string) => {
  const mailContent: MailContentType = {
    sender: {
      email: "devx.margins@gmail.com",
      name: process.env.WEB_APPLICATION_NAME as string,
    },
    to: [
      {
        email: user.email,
        name: user.name,
      },
    ],
    subject: `Your ${process.env.WEB_APPLICATION_NAME} OTP`,
    htmlContent: getOtpTemplate(user.name, otp),
  };
  pushToEmailQueue(mailContent);
}

export const sendWelcomeEmail = async (email: string, plainPassword: string) => {
  const mailContent: MailContentType = {
    sender: {
      email: process.env.BREVO_EMAIL!,
      name: process.env.WEB_APPLICATION_NAME as string
    },
    to: [{ email }],
    subject: "User Credentials",
    htmlContent: getWelcomeUserTemplate(email, plainPassword)
  }
  pushToEmailQueue(mailContent);
}

export const sendPolicyShareEmail = async (email: string, token: string, link: string, expiresAt: Date) => {
  const emailContent: MailContentType = {
    sender: { email: process.env.BREVO_EMAIL!, name: process.env.WEB_APPLICATION_NAME! },
    to: [{ email }],
    subject: "Policy File shared with you",
    htmlContent: getPolicyShareTemplate(token, link, expiresAt)
  }
  pushToEmailQueue(emailContent);
}

export const sendPasswordResetEmail = async (email: string, name: string, token: string) => {
  const emailContent: MailContentType = {
    sender: { email: process.env.BREVO_EMAIL!, name: process.env.WEB_APPLICATION_NAME! },
    to: [{ email }],
    subject: "Password Reset Token",
    htmlContent: getPasswordResetTemplate(name, token)
  }
  pushToEmailQueue(emailContent)
}

export const sendEmailForFileSharing = (fileSharingDetails: any[], file: FileSchemaType, fileId: Types.ObjectId, flag: string) => {

  const FRONTEND_BASE_URL = process.env.FRONTEND_BASE_URL;
  const BREVO_EMAIL = process.env.BREVO_EMAIL

  for (const share of fileSharingDetails) {
    const shareLink = `${FRONTEND_BASE_URL}/shared/file/${fileId}?token=${share.token}`;

    const mailContent: MailContentType = {
      sender: { email: BREVO_EMAIL! },
      to: [{ email: share.email }],
      subject: flag === "NEW" ? "File has been shared with you" : "Your file access was updated",
      htmlContent: getFileShareTemplate(file.name, shareLink, share.expiresAt)
    };

    pushToEmailQueue(mailContent);
  }
}