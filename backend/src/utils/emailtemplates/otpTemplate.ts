export const getOtpTemplate = (userName: string, otp: string): string => {
  const appName = process.env.WEB_APPLICATION_NAME ?? "Secure Portal";

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta content="width=device-width, initial-scale=1.0" name="viewport" />
  <title>Verification Code - ${appName}</title>
  <style>
    body { margin:0; padding:0; font-family: -apple-system, system-ui, BlinkMacSystemFont; -webkit-font-smoothing: antialiased; }
  </style>
</head>
<body style="background-color:#ffffff; margin:0; padding:0;">
  <div style="min-height:100vh; display:flex; flex-direction:column; align-items:center; justify-content:center; padding:32px 10px">
    <div style="width:100%; max-width:700px; overflow:hidden;">
      
      <!-- Header -->
      <div style="padding: 24px 32px;">
      <!--<div style="padding: 24px 32px;"> -->
        <div style="display:flex; align-items:center; gap:8px;">
          <img alt="logo" src="https://res.cloudinary.com/dajfzeebr/image/upload/v1769259806/image_bhaynl.png"
               style="height:auto; width: 40px;" />
          <!-- <span style="font-size:24px; font-weight:700; color:#111827; letter-spacing:-0.025em;">${appName}</span> -->
        </div>
      </div>

      <!-- Main content -->
      <div style="padding:32px; line-height:1.6; color:#374151;">
        <h1 style="font-size:24px; font-weight:700; color:#111827; margin:0 0 16px 0;">
          Verification Code
        </h1>
        
        <p style="font-size:16px; margin:0 0 24px 0;">
          Hi <strong>${userName}</strong>,
        </p>
        
        <p style="font-size:16px; margin:0 0 24px 0;">
          Your One-Time Password (OTP) for <strong>${appName}</strong> is below. Use this code to complete your verification.
        </p>

        <!-- OTP Box -->
        <div style="background:#F9FAFB; border-radius:8px; border:1px dashed #F97316; padding:24px; text-align:center; margin:32px 0;">
          <p style="font-size:12px; font-weight:600; color:#6B7280; margin:0 0 8px 0; text-transform:uppercase; letter-spacing:0.05em;">
            Verification Code
          </p>
          <p style="font-size:36px; font-weight:800; color:#F97316; margin:0; letter-spacing:8px;">
            ${otp}
          </p>
        </div>

        <p style="font-size:14px; color:#6B7280; margin:0 0 24px 0;">
          This code is valid for <strong>5 minutes</strong>. If you did not request this code, please ignore this email or contact support if you have concerns.
        </p>

        <p style="font-size:16px; color:#4B5563; margin:32px 0 0 0;">
          Stay secure,<br>
          <strong>The ${appName} Team</strong>
        </p>
      </div>

      <!-- Footer -->
      <div style="border-top:1px solid #E5E7EB; padding:24px 32px; background:#F9FAFB; text-align:center;">
        <p style="font-size:12px; color:#9CA3AF; margin:0 0 8px 0;">
          © 2026 ${appName}. All rights reserved.
        </p>
        <div style="font-size:12px; color:#9CA3AF;">
          <a href="#" style="color:#9CA3AF; text-decoration:none;">Website</a> • 
          <a href="#" style="color:#9CA3AF; text-decoration:none;">Privacy Policy</a>
        </div>
      </div>
    </div>
  </div>
</body>
</html>
  `;
};
