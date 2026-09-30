export const getFileShareTemplate = (fileName: string, shareLink: string, expiresAt?: Date): string => {
  const appName = process.env.WEB_APPLICATION_NAME ?? "Secure Portal";
  
  const expirationHtml = expiresAt ? `
    <div style="background-color: #FEF3C7; border-radius: 8px; border-left: 4px solid #D97706; padding: 16px; margin: 24px 0;">
      <p style="font-size: 14px; color: #92400E; margin: 0;">
        This link will automatically expire on <strong>${expiresAt.toLocaleString()}</strong>.
      </p>
    </div>
  ` : "";

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta content="width=device-width, initial-scale=1.0" name="viewport" />
  <title>File Shared with You - ${appName}</title>
  <style>
    body { margin:0; padding:0; font-family: -apple-system, system-ui, BlinkMacSystemFont; -webkit-font-smoothing: antialiased; }
  </style>
</head>
<body style="background-color: #ffffff; margin:0; padding:0;">
  <div style="min-height:100vh; display:flex; flex-direction:column; align-items:center; justify-content:center; padding:32px 10px">
    <div style="width:100%; max-width:700px; overflow:hidden;">
      
      <!-- Header -->
      <div style="padding: 24px 32px;">
        <div style="display:flex; align-items:center; gap:8px;">
          <img alt="logo" src="https://res.cloudinary.com/dajfzeebr/image/upload/v1769259806/image_bhaynl.png"
               style="height:auto; width: 40px;" />
          <!-- <span style="font-size:24px; font-weight:700; color:#111827; letter-spacing:-0.025em;">${appName}</span> -->
        </div>
      </div>

      <!-- Main content -->
      <div style="padding:32px; line-height:1.6; color:#374151;">
        <h1 style="font-size:24px; font-weight:700; color:#111827; margin:0 0 16px 0;">
          File Shared with You
        </h1>
        
        <p style="font-size:16px; margin:0 0 24px 0;">
          Hello,
        </p>
        
        <p style="font-size:16px; margin:0 0 24px 0;">
          A file has been shared with you via <strong>${appName}</strong>. You can access it using the button below.
        </p>

        <!-- File Details -->
        <div style="background:#F9FAFB; border-radius:8px; padding:20px; margin:24px 0; border:1px solid #E5E7EB;">
          <p style="margin:0; font-size:14px; color:#6B7280;">File Name:</p>
          <p style="margin:4px 0 0 0; font-size:16px; font-weight:600; color:#111827;">${fileName}</p>
        </div>

        ${expirationHtml}

        <!-- Call to Action -->
        <div style="padding:16px 0; text-align:center; margin:32px 0;">
          <a href="${shareLink}" target="_blank" 
             style="display:inline-block; background:#F97316; color:#FFFFFF; font-weight:600; padding:12px 40px; border-radius:8px; text-decoration:none; box-shadow:0 1px 2px rgba(0,0,0,0.05);">
            View File
          </a>
        </div>

        <p style="font-size:14px; color:#6B7280; margin:0;">
          If the button above doesn't work, copy and paste this link into your browser:
          <br>
          <a href="${shareLink}" style="color:#F97316; text-decoration:none; word-break:break-all;">${shareLink}</a>
        </p>

        <p style="font-size:16px; color:#4B5563; margin:32px 0 0 0;">
          Cheers,<br>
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
