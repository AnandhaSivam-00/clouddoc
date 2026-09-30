import { AuditCreatedEventPayload } from "../../config/types";
import { RecipientInfo } from "../../services/types";
import { capabilities } from "../naming";

export const getPermissionUpdateTemplate = (
  actorName: string,
  auditLog: AuditCreatedEventPayload,
  reciptions?: RecipientInfo
) => {
  const { details } = auditLog;
  const oldValues = details?.oldValues || {};
  const newValues = details?.newValues || {};


  const hasPermanentDelete = newValues?.actions.some((a: string) =>
    ['FILE_DELETE', 'FOLDER_DELETE'].includes(a)
  );

  const hasSoftDelete = newValues?.actions.some((a: string) =>
    ['FILE_SOFT_DELETE', 'FOLDER_SOFT_DELETE'].includes(a)
  );

  const hasManagePermissions = newValues?.actions.some((a: string) =>
    ['FILE_MANAGE_PERMISSIONS', 'FOLDER_MANAGE_PERMISSIONS'].includes(a)
  );

  const formatOldActions = oldValues?.actions?.map((action: string, index: number) => {
    return `<li id=${index}>${capabilities?.find((c) => c.id === action)?.description}</li>`
  }).join('\n')

  const formatNewActions = newValues?.actions?.map((action: string, index: number) => {
    return `<li id=${index}>${capabilities?.find((c) => c.id === action)?.description}</li>`
  }).join('\n')

  // Build security messages
  const securityTips: string[] = [];

  if(hasPermanentDelete) {
    securityTips.push(
      `If you delete this ${details?.metadata?.resourceType} / permissions, <strong>poof!</strong> — it's <strong>permanently gone</strong> from our database. No recovery possible. Think very carefully before pressing delete!`
    );
  }

  if(hasSoftDelete && !hasPermanentDelete) {
    securityTips.push(
      `Deleting this ${details?.metadata?.resourceType} will move it to trash — not permanently removed yet. You (or an admin) might still recover it… but don't count on it forever 😉`
    );
  }

  if(hasManagePermissions) {
    securityTips.push(
      `You now have <strong>admin-level control</strong> over this ${details?.metadata?.resourceType}'s permissions 🔐. Use this power responsibly — don't accidentally turn your colleagues into permanent visitors or lock them out!`
    );
  }

  // Fallback when no risky permissions
  const defaultTip =
    `Treat this access like your favorite playlist password — enjoy it, but <strong>never share it</strong>. ${process.env.WEB_APPLICATION_NAME} never asks for your password via email. If something feels off… it probably is. 🐟`;

  const showSecuritySection = securityTips.length > 0 || true;
  const securityContent = securityTips.length > 0
    ? securityTips.map(tip => `<p style="font-size: 14px; color: #4B5563; margin: 0 0 10px 0;">${tip}</p>`).join('')
    : `<p style="font-size: 14px; color: #4B5563; margin: 0;">${defaultTip}</p>`;

  // Expiration info
  let expirationHtml = '';
  if(newValues?.expireAt && new Date(newValues?.expireAt) > new Date()) {
    const expireDate = new Date(newValues?.expireAt).toLocaleString('en-US', {
      dateStyle: 'medium',
      timeStyle: 'short'
    });
    expirationHtml = `
      <div style="background-color: #FEF3C7; border-radius: 8px; border-left: 4px solid #D97706; padding: 16px; margin: 24px 0;">
        <h3 style="font-size: 14px; font-weight: 600; color: #92400E; margin: 0 0 8px 0;">
          Important: Temporary Access
        </h3>
        <p style="font-size: 14px; color: #92400E; margin: 0;">
          This access will automatically expire on <strong>${expireDate}</strong>.<br>
          After that date you will lose permission — plan accordingly!
        </p>
      </div>
    `;
  }

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta content="width=device-width, initial-scale=1.0" name="viewport" />
  <title>Access Granted - ${process.env.WEB_APPLICATION_NAME}</title>
  <style>
    body { margin:0; padding:0; font-family: -apple-system, system-ui, BlinkMacSystemFont; -webkit-font-smoothing: antialiased; }

    @media only screen and (max-width: 600px) {
      thead { 
        display: none; 
      }
      tr { 
        display: block; 
        margin-bottom: 28px; 
        border: 1px solid #E5E7EB; 
        border-radius: 8px; 
      }
      td { 
        display: block; 
        width: 100% !important; 
        padding: 12px 16px !important; 
        border-bottom: 1px solid #F3F4F6; 
      }
      td:last-child { 
        border-bottom: 0; 
      }
      td:first-child { 
        font-weight: 700; 
        font-size: 15px; 
        background: #F9FAFB;
      }
    }
  </style>
</head>
<body style="background-color:#F3F4F6; margin:0; padding:0;">
  <div style="min-height:100vh; display:flex; flex-direction:column; align-items:center; justify-content:center; padding:32px 10px">
    <div style="width:100%; max-width:672px; overflow:hidden;">
      
      <!-- Header -->
      <div style="border-bottom:1px solid #E5E7EB; padding-bottom: 10px">
        <div style="display:flex; align-items:center; gap:8px;">
          <img alt="logo" src="https://res.cloudinary.com/dajfzeebr/image/upload/v1769259806/image_bhaynl.png"
               style="height:auto; width: 40px;" />
          <span style="font-size:24px; font-weight:700; color:#111827; letter-spacing:-0.025em;">${process.env.WEB_APPLICATION_NAME}</span>
        </div>
      </div>

      <!-- Main content -->
      <div style="padding:24px 10px; line-height:1.5;">
        <h1 style="font-size:28px; font-weight:700; color:#111827; margin:0 0 24px 0;">
          Permissions Updated 🎉
        </h1>
        
        <p style="font-size:16px; margin:0 0 24px 0; color:#374151;">
          Hi ${reciptions?.name},
        </p>
        
        <p style="font-size:16px; line-height:1.625; margin:0 0 24px 0; color:#4B5563;">
          <strong>${actorName}</strong> has just updated your access to the following ${auditLog.details?.metadata?.resourceType} in ${process.env.WEB_APPLICATION_NAME}.
        </p>

        <!-- Resource table -->
        <div style="margin-bottom:32px;">
          <h2 style="font-size:18px; font-weight:700; color:#111827; margin:0 0 12px 0;">
            Your Updated Access
          </h2>
          <div style="overflow:hidden; border:1px solid #E5E7EB; border-radius:8px;">
            <table style="width:100%; font-size:14px; text-align:left; border-collapse:collapse;">
              <thead style="background:#F9FAFB; color:#111827; font-weight:600; border-bottom:1px solid #E5E7EB;">
                <tr>
                  <th style="padding:12px 16px;">Resource</th>
                  <th style="padding:12px 16px;">Old Access</th>
                  <th style="padding:12px 16px;">New Access</th>
                </tr>
              </thead>
              <tbody>
                <tr style="background:#FFFFFF;">
                  <td style="padding:12px 16px; font-weight:500; color:#111827; word-wrap: break-word; overflow-wrap: break-word; text-wrap: pretty;">
                    ${auditLog.resourceName || 'Resource'}
                  </td>
                  <td style="padding:12px 5px; color:#f7ca86; font-weight:300;" class="old-access">
                    <ul>
                      ${formatOldActions}
                    </ul>
                  </td>
                  <td style="padding:12px 5px; color:#059669; font-weight:300;" class="new-access">
                    <ul>
                      ${formatNewActions}
                    </ul>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Security Tip -->
        <div style="background:#F9FAFB; border-radius:8px; border-left:4px solid #F97316; padding:16px; margin:24px 0;">
          <h3 style="font-size:14px; font-weight:600; color:#111827; margin:0 0 8px 0;">
            Security Tip${securityTips.length > 1 ? 's' : ''}:
          </h3>
          ${securityContent}
        </div>

        <!-- Expiration info (only if exists) -->
        ${expirationHtml}

        <!-- Call to action -->
        <div style="padding:16px 0; text-align:center; margin:32px 0;">
          <a href="${process.env.FRONTEND_BASE_URL}/${reciptions?.role?.replace("-", "")}/access/${auditLog.resourceId}/details" target="_blank" 
             style="display:inline-block; background:#F97316; color:#FFFFFF; font-weight:600; padding:12px 40px; border-radius:8px; text-decoration:none; box-shadow:0 1px 2px rgba(0,0,0,0.05);">
            Go to Access →
          </a>
        </div>

        <p style="font-size:16px; color:#4B5563; margin:0;">
          Happy (and careful) collaborating,<br>
          The ${process.env.WEB_APPLICATION_NAME} Team
        </p>
      </div>

    </div>
  </div>
      <!-- Footer -->
      <div style="border-top:1px solid #E5E7EB; padding:32px; background:#F9FAFB; text-align:center;">
        <p style="font-size:12px; color:#9CA3AF; margin:0 0 8px 0;">
          © 2026 ${process.env.WEB_APPLICATION_NAME}. All rights reserved.
        </p>
        <div style="font-size:12px; color:#9CA3AF;">
          <a href="#" style="color:#9CA3AF; text-decoration:none;">Website</a> • 
          <a href="#" style="color:#9CA3AF; text-decoration:none;">Privacy Policy</a>
        </div>
      </div>
</body>
</html>
  `;
};