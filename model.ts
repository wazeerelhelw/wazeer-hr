export type Kind = "Leave" | "Permission" | "Loan";
export type RequestItem = {
  id: number;
  kind: Kind;
  title: string;
  details: string;
  reason: string;
  status: "Pending" | "Cancelled" | "Approved" | "Rejected";
  stage?: "manager" | "hr";
  managerAt?: number;
  hrAt?: number;
  start?: string;
  end?: string;
  amount?: number;
  term?: number;
  consent?: boolean;
  days?: number;
};
export type Shift = { start: number; end?: number };
export function attendanceClosed(shifts: Shift[], now: Date) {
  const start = +midnight(now);
  const end = +new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return shifts.some((x) => x.end != null && x.start >= start && x.start < end);
}
export const taskStates = ["To do", "In progress", "Completed"] as const;
type TaskStatus = (typeof taskStates)[number];
export type TaskEvent =
  | { type: "note"; at: number; text: string }
  | { type: "status"; at: number; from: TaskStatus; to: TaskStatus };
export type Task = {
  history?: TaskEvent[];
  id: number;
  title: string;
  description: string;
  assignedBy: string;
  due: number;
  status: (typeof taskStates)[number];
};
export type Announcement = {
  id: number;
  title: string;
  body: string;
  demo?: boolean;
  read?: boolean;
};
export type Data = {
  site?: import("./geofence").SiteGroup | { invalid: true } | null;
  announcements?: Announcement[];
  shifts: Shift[];
  requests: RequestItem[];
  tasks?: Task[];
  profile?: {
    employeeId: string;
    phone: string;
    email: string;
    department: string;
    branch?: string;
    manager?: string;
  };
};
export const day = (d: Date) =>
  d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
export const time = (d: Date) =>
  d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
export const money = (n: number) =>
  "SAR " + n.toLocaleString("en-US", { maximumFractionDigits: 2 });
export const midnight = (d: Date) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const daysBetween = (a: Date, b: Date) =>
  Math.round((+midnight(b) - +midnight(a)) / 86400000) + 1;
export function duration(ms: number) {
  const mins = Math.floor(ms / 60000);
  return [Math.floor(mins / 60), mins % 60]
    .map((x) => String(x).padStart(2, "0"))
    .join(":");
}
export function repayment(amount: number, months: number, now: Date) {
  const month = (offset: number) =>
    new Date(now.getFullYear(), now.getMonth() + offset, 1).toLocaleDateString(
      "en-US",
      { month: "short", year: "numeric" },
    );
  const regular = Math.floor((amount * 100) / months) / 100;
  const last = (amount * 100 - Math.round(regular * 100) * (months - 1)) / 100;
  return [
    money(regular) + " / month for " + months + " months",
    month(1) + " – " + month(months),
    ...(last !== regular ? ["Final payment " + money(last)] : []),
  ].join("\n");
}
