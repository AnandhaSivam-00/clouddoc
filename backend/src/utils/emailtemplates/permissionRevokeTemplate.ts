import { AuditCreatedEventPayload } from "../../config/types";
import { RecipientInfo } from "../../services/types";
import { capabilities } from "../naming";

export const getPermissionRevokeTemplate = (
  actorName: string,
  auditLog: AuditCreatedEventPayload,
  reciptions?: RecipientInfo
) => {
  const resourceType = auditLog.details?.metadata?.resourceType?.toLowerCase() || 'resource';

  const formatActions = auditLog.details?.oldValues?.actions?.map((action: string, index: number) => {
    return `<li id=${index}>${capabilities?.find((c) => c.id === action)?.description}</li>`
  }).join('\n')

  const revokedMessage = auditLog.details?.oldValues?.actions ? 
    `<p style="font-size:15px; color:#7F1D1D; margin:0 0 12px 0;">
      ${actorName} has removed your access to this ${resourceType} - The following are the revoked permissions from you:
    </p>
    <ul style="font-size:10px; margin:0;">
      ${formatActions}
    </ul>` : 
    `<p style="font-size:15px; color:#7F1D1D; margin:0;">
        ${actorName} has removed your access to this ${resourceType} — it appears they may have fully deleted the resource itself or cleared / revoked all associated permissions (including yours and possibly those of other users).
     </p>`;

  const sadMessages = [
    "Looks like the party is over... someone pulled the plug 🎉→💀",
    "Your VIP pass just got politely escorted out the back door 🕶️",
    "Access denied. The bouncer said \"not tonight, pal\" 🚪",
    "Permission? What permission? Poof — gone like my motivation on Monday mornings 🌀"
  ];
  const randomSadMessage = sadMessages[Math.floor(Math.random() * sadMessages.length)];

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Access Revoked - CloudDoc</title>
  <style>
    body { margin:0; padding:0; font-family: -apple-system, system-ui, BlinkMacSystemFont; -webkit-font-smoothing: antialiased; }
  </style>
</head>
<body style="background-color: #ffffff; margin:0; padding:0;">
  <div style="min-height:100vh; display:flex; flex-direction:column; align-items:center; justify-content:center; padding:32px 10px">
    <div style="width:100%; max-width:672px; overflow:hidden;">

      <!-- Header -->
      <div style="padding-bottom: 10px">
        <div style="display:flex; align-items:center; gap:10px;">
          <img alt="CloudDoc logo" src="https://res.cloudinary.com/dajfzeebr/image/upload/v1769259806/image_bhaynl.png"
               style="height:auto; width: 40px;" />
          <span style="font-size:26px; font-weight:700; color:#111827;">CloudDoc</span>
        </div>
      </div>

      <!-- Main content -->
      <div style="padding:24px 10px; line-height:1.6; color:#374151;">

        <h1 style="font-size:28px; font-weight:700; color:#111827; margin:0 0 24px 0;">
          Permissions Revoked 😔
        </h1>

        <p style="font-size:16px; margin:0 0 8px 0;">
          Hi ${reciptions?.name},
        </p>

        <p style="font-size:16px; margin:0 0 24px 0; color:#4B5563;">
          <strong>${actorName}</strong> has revoked your access to the <strong>${auditLog.resourceName || 'resource'}</strong> ${resourceType}.
        </p>

        <div style="background:#FEF2F2; border-left:4px solid #EF4444; padding:16px 20px; border-radius:8px; margin:24px 0;">
          <h3 style="font-size:15px; font-weight:600; color:#991B1B; margin:0 0 12px 0;">
            🔴 Revocation Notice
          </h3>
          <p style="font-size:15px; color:#7F1D1D; margin:0 0 12px 0;">
            ${randomSadMessage}
          </p>
          <p style="font-size:14px; color:#991B1B; margin:12px 0 0 0; font-style:italic;">
            (okay fine… it was probably for a good reason… maybe)
          </p>
        </div>

        <div style="margin:32px 0;">
          <h2 style="font-size:18px; font-weight:600; color:#111827; margin:0 0 12px 0;">
            What happened?
          </h2>
          <div style="background:#FFF5F5; border:1px solid #FEE2E2; border-radius:8px; padding:20px;">
            ${revokedMessage}
          </div>
        </div>

        <div style="background:#F9FAFB; border-radius:8px; padding:20px; margin:32px 0; border-left:4px solid #F97316;">
          <h3 style="font-size:15px; font-weight:600; color:#111827; margin:0 0 12px 0;">
            Next steps?
          </h3>
          <p style="font-size:14px; color:#4B5563; margin:0 0 16px 0;">
            If you believe this was a mistake (or you just really need that file back), reach out to <strong>${actorName}</strong> or your friendly admin team.
          </p>
        </div>

        <p style="font-size:15px; color:#4B5563; margin:32px 0 0 0;">
          Stay secure out there,<br>
          The CloudDoc Team
        </p>

      </div>


    </div>
  </div>
      <!-- Footer -->
      <div style="border-top:1px solid #E5E7EB; padding:32px; background:#F9FAFB; text-align:center;">
        <p style="font-size:12px; color:#9CA3AF; margin:0 0 8px 0;">
          © 2026 CloudDoc. All rights reserved.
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