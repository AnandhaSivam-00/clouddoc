export const getWelcomeUserTemplate = (email: string, plainPassword: string): string => {
  const appName = process.env.WEB_APPLICATION_NAME ?? "Secure Portal";
  const loginUrl = `${process.env.FRONTEND_BASE_URL}/login`;

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta content="width=device-width, initial-scale=1.0" name="viewport" />
  <title>Welcome to ${appName}</title>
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
        <h1 style="font-size:28px; font-weight:800; color:#111827; margin:0 0 16px 0; letter-spacing:-0.025em;">
          Welcome to ${appName}! 🎉
        </h1>
        
        <p style="font-size:16px; margin:0 0 24px 0;">
          Hi there,
        </p>
        
        <p style="font-size:16px; margin:0 0 24px 0;">
          Your account has been successfully created. We're excited to have you on board! Below are your temporary login credentials.
        </p>

        <!-- Credentials Box -->
        <div style="background:#F9FAFB; border-radius:12px; border:1px solid #E5E7EB; padding:24px; margin:32px 0;">
          <h3 style="font-size:14px; font-weight:700; color:#111827; margin:0 0 16px 0; text-transform:uppercase; letter-spacing:0.05em;">
            Your Login Details
          </h3>
          <div style="margin-bottom:12px;">
            <p style="margin:0; font-size:13px; color:#6B7280;">Email Address:</p>
            <p style="margin:4px 0 0 0; font-size:15px; font-weight:600; color:#111827;">${email}</p>
          </div>
          <div>
            <p style="margin:0; font-size:13px; color:#6B7280;">Temporary Password:</p>
            <p style="margin:4px 0 0 0; font-size:15px; font-weight:600; color:#111827;">${plainPassword}</p>
          </div>
        </div>

        <p style="font-size:15px; color:#6B7280; margin:0 0 32px 0; font-style:italic;">
          Note: For security, we recommend changing your password immediately after your first login.
        </p>

        <!-- Call to Action -->
        <div style="padding:16px 0; text-align:center;">
          <a href="${loginUrl}" target="_blank" 
             style="display:inline-block; background:#F97316; color:#FFFFFF; font-weight:600; padding:14px 48px; border-radius:8px; text-decoration:none; box-shadow:0 1px 2px rgba(0,0,0,0.05);">
            Login to Your Account
          </a>
        </div>

        <p style="font-size:16px; color:#4B5563; margin:40px 0 0 0;">
          Happy collaborating,<br>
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
