export type EmailState = {
    data: {
        stats: EmailStatsType,
        logs: EmailLogType[],
        content: EmailContentResponseType
    }
    error: string | null,
    loading: boolean,
    logLoading:boolean
    emailContentLoading:boolean
    hasMore: boolean,
    nextOffset: number
}

export interface EmailStatsType {
    blocked: number,
    clicks: number,
    date: Date | undefined,
    delivered: number,
    hardBounces: number,
    invalid: number,
    opens: number,
    requests: number,
    softBounces: number,
    spamReports: number,
    uniqueClicks: number,
    uniqueOpens: number,
    unsubscribed: number
}

export interface EmailLogType {
    date: string,
    email: string,
    event: "error" | "bounces" | "hardBounces" | "softBounces" | "delivered" | "spam" | "requests" | "opened" | "clicks" | "invalid" | "deferred" | "blocked" | "unsubscribed" | "loadedByProxy",
    messageId: string,
    from: string | null,
    ip: string | null,
    link: string | null,
    reason: string | null,
    subject: string | null,
    tag: string | null,
    templateId: BigInteger | null
}

export interface EmailLogParams {
    limit?: number;
    offset?: number;
    startDate?: string;
    endDate?: string;
    days?: number;
    email?: string;
    event?: EmailEvents;
    tags?: string;
    messageId?: string;
    templateId?: number;
    sort?: "asc" | "desc";
}

export interface EmailLogResponseType {
    logs: EmailLogType[];
    hasMore: boolean;
    nextOffset: number;
}

export type EmailEvents =
    "All" |
    "error" | "bounces"
    | "hardBounces"
    | "softBounces"
    | "delivered"
    | "spam"
    | "requests"
    | "opened"
    | "clicks"
    | "invalid"
    | "deferred"
    | "blocked"
    | "unsubscribed"
    | "loadedByProxy";

export type EmailContentResponseType = {
    attachmentCount: number,
    body: string,
    datte: string,
    email: string,
    events: {
        name: string,
        time: string
    }[],
    subject: string,
    templateId: BigInteger | null
}

export const EVENT_STYLES: Record<EmailEvents, string> = {
  All: "bg-slate-500/15 text-slate-400",

  delivered: "bg-emerald-500/15 text-green-400",
  opened: "bg-emerald-500/15 text-emerald-400",
  clicks: "bg-amber-500/15 text-amber-400",
  requests: "bg-emerald-500/15 text-blue-400",

  deferred: "bg-yellow-500/15 text-yellow-400",
  softBounces: "bg-orange-500/15 text-orange-400",
  hardBounces: "bg-red-600/15 text-red-500",
  bounces: "bg-red-500/15 text-red-400",

  spam: "bg-pink-500/15 text-pink-400",
  unsubscribed: "bg-purple-500/15 text-purple-400",
  blocked: "bg-zinc-500/15 text-zinc-300",
  invalid: "bg-rose-500/15 text-rose-400",
  error: "bg-red-700/20 text-red-400",

  loadedByProxy: "bg-cyan-500/15 text-cyan-400",
};
