import http from "node:http";
import { readFileSync } from "node:fs";
import { locationError, validSite } from "./geofence.ts";
function assignedSite(username) {
  try {
    const config = JSON.parse(
      readFileSync(
        process.env.WAZEER_LOCATIONS ||
          new URL("./locations.json", import.meta.url),
        "utf8",
      ).replace(/^\uFEFF/, ""),
    );
    if (
      !config.assignments ||
      typeof config.assignments !== "object" ||
      Array.isArray(config.assignments) ||
      !config.sites
    )
      throw Error();
    if (!Object.hasOwn(config.assignments, username)) return null;
    const assigned = config.assignments[username];
    const ids = Array.isArray(assigned) ? assigned : [assigned];
    if (
      !ids.length ||
      !ids.every(
        (id) =>
          typeof id === "string" &&
          Object.hasOwn(config.sites, id) &&
          validSite(config.sites[id]),
      )
    )
      throw Error();
    const sites = ids.map((id) => config.sites[id]);
    return {
      sites,
      name: sites.length === 1 ? sites[0].name : "Assigned branches",
    };
  } catch {
    return { invalid: true };
  }
}
import { attendanceClosed } from "./model.ts";
import { DatabaseSync } from "node:sqlite";
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { homedir } from "node:os";
import {
  day,
  daysBetween,
  midnight,
  money,
  repayment,
  time,
  taskStates,
} from "./model.ts";
const dir = join(process.env.LOCALAPPDATA || homedir(), "WazeerHR");
mkdirSync(dir, { recursive: true });
const db = new DatabaseSync(process.env.TEST_DB || join(dir, "local.sqlite"));
db.exec("CREATE TABLE IF NOT EXISTS store(id TEXT PRIMARY KEY, value TEXT)");
const get = (k) =>
  JSON.parse(
    db.prepare("SELECT value FROM store WHERE id=?").get(k)?.value || "null",
  );
const put = (k, v) =>
  db
    .prepare("INSERT OR REPLACE INTO store VALUES (?,?)")
    .run(k, JSON.stringify(v));
const random = () => randomBytes(24).toString("hex");
if (!get("accounts")) {
  const accounts = {},
    lines = [];
  for (const role of ["employee", "manager", "hr"]) {
    const password = process.env.TEST_DB ? random() : random().slice(0, 14),
      salt = random();
    accounts[role] = {
      salt,
      hash: scryptSync(password, salt, 32).toString("hex"),
    };
    lines.push(role + " " + password);
  }
  if (!process.env.TEST_DB)
    writeFileSync(join(dir, "demo-logins.txt"), lines.join("\n"), {
      mode: 0o600,
      flag: "wx",
    });
  put("accounts", accounts);
}
const sessions = new Map(),
  accounts = get("accounts");
let attempts = [];
function check(ok, message = "Invalid request", status = 400) {
  if (!ok) throw Object.assign(new Error(message), { status });
}
function create(r, requests) {
  const { kind, reason, title, start, end, amount, term, consent } = r;
  check(
    typeof reason === "string" &&
      reason.length <= 2000 &&
      (kind === "Leave" || reason.trim()),
    "Check reason (maximum 2000 characters)",
  );
  const now = new Date(),
    id = Math.max(+now, (requests[0]?.id || 0) + 1);
  const base = { kind, reason, id, status: "Pending", stage: "manager" };
  if (kind === "Loan") {
    check(
      Number.isInteger(amount) &&
        amount > 0 &&
        amount <= 9999999 &&
        [3, 6, 9, 12].includes(term) &&
        consent === true,
    );
    return {
      ...base,
      title: "Loan · " + money(amount),
      amount,
      term,
      consent,
      details: repayment(amount, term, now),
    };
  }
  const a = new Date(start),
    b = new Date(end);
  check(
    typeof start === "string" &&
      typeof end === "string" &&
      a >= midnight(now) &&
      b >= a,
    "Check request dates",
  );
  if (kind === "Permission") {
    check(
      ["Early departure", "Late arrival"].includes(title) &&
        day(a) === day(b) &&
        b > a,
    );
    return {
      ...base,
      title,
      details: day(a) + " · " + time(a) + " – " + time(b),
    };
  }
  check(kind === "Leave" && ["Annual leave", "Sick leave"].includes(title));
  const days = daysBetween(a, b);
  const reserved = requests
    .filter(
      (x) =>
        x.title === "Annual leave" &&
        ["Pending", "Approved"].includes(x.status),
    )
    .reduce((n, x) => n + x.days, 0);
  check(
    title !== "Annual leave" || days + reserved <= 14,
    "Insufficient leave balance",
  );
  return {
    ...base,
    title,
    days,
    details: day(a) + " – " + day(b) + " · " + days + " days",
  };
}
const users = [
  {
    username: "employee",
    employeeId: "EMP-001",
    department: "Operations",
    branch: "Head office",
    manager: "manager",
    email: "employee@wazeer.test",
    phone: "+12025550101",
    role: "employee",
  },
  {
    username: "manager",
    name: "Karim Hassan",
    email: "manager@wazeer.test",
    phone: "+12025550102",
    role: "manager",
  },
  {
    username: "hr",
    email: "hr@wazeer.test",
    phone: "+12025550103",
    role: "hr",
  },
];
function resolveUser(value) {
  if (typeof value !== "string") return;
  const id = value
    .trim()
    .toLowerCase()
    .replace(/[٠-٩۰-۹]/g, (c) => String(c.charCodeAt(0) & 15));
  const phone = id.replace(/[\s().-]/g, "").replace(/^(\+|00)/, "");
  return users.find(
    (u) => u.username === id || u.email === id || u.phone.slice(1) === phone,
  );
}
function handle(path, p, token) {
  const now = Date.now();
  if (path === "/health") return { ok: true };
  if (path === "/login") {
    attempts = attempts.filter((t) => now - t < 60000);
    check(attempts.length < 15, "Try again in one minute", 429);
    attempts.push(now);
    const user = resolveUser(p.identifier);
    const a = accounts[user?.role ?? "employee"];
    check(
      typeof p.password === "string" &&
        timingSafeEqual(
          Buffer.from(a.hash, "hex"),
          scryptSync(p.password, a.salt, 32),
        ) &&
        user,
      "Invalid sign-in",
      401,
    );
    attempts.pop();
    const token = random();
    sessions.set(token, {
      role: user.role,
      username: user.username,
      expires: now + 28800000,
    });
    return { token, role: user.role };
  }
  const session = sessions.get(token);
  check(session && session.expires > now, "Sign in again", 401);
  const { role } = session;
  if (path === "/logout") {
    sessions.delete(token);
    return {};
  }
  const data = get("data") || { shifts: [], requests: [] };
  if (role === "employee" && !data.tasks) {
    const due = (offset) => {
      const date = new Date(now);
      date.setDate(date.getDate() + offset);
      return date.setHours(12, 0, 0, 0);
    };
    data.tasks = [
      {
        id: 1,
        title: "Review your timesheet",
        description:
          "Check this week’s attendance and report missing entries to your manager.",
        assignedBy: "Manager",
        due: due(0),
        status: "In progress",
      },
      {
        id: 2,
        title: "Prepare the team update",
        description:
          "Summarize completed work and open items for the next team meeting.",
        assignedBy: "Manager",
        due: due(2),
        status: "To do",
      },
      {
        id: 3,
        title: "Confirm emergency contacts",
        description: "Verify your emergency contact details with HR.",
        assignedBy: "HR",
        due: due(4),
        status: "To do",
      },
      {
        id: 4,
        title: "Read the leave policy",
        description: "Review the annual leave policy in the employee handbook.",
        assignedBy: "HR",
        due: due(-1),
        status: "Completed",
      },
    ];
    put("data", data);
  }
  const { shifts, requests } = data;
  if (!data.announcements) {
    data.announcements = [
      {
        id: now,
        demo: true,
        title: "Welcome to the employee portal",
        body: "Open the bell on your home screen to read company announcements and check request decisions.\n\nOpen an announcement to read it in full. You can return to it at any time.",
      },
    ];
    put("data", data);
  }
  const readKey = "read-announcements:" + session.username;
  const site = role === "employee" ? assignedSite(session.username) : null;
  const read = get(readKey) || [];
  if (path !== "/state") {
    if (path === "/announce") {
      check(role === "hr", "Invalid request", 403);
      check(
        typeof p.title === "string" &&
          p.title.trim() &&
          p.title.length <= 100 &&
          typeof p.body === "string" &&
          p.body.trim() &&
          p.body.length <= 3000,
      );
      data.announcements.unshift({
        id: Math.max(now, data.announcements[0].id + 1),
        title: p.title.trim(),
        body: p.body.trim(),
      });
    } else if (path === "/read-announcement") {
      check(role === "employee", "Invalid request", 403);
      check(data.announcements.some((a) => a.id === p.id));
      if (!read.includes(p.id)) {
        read.push(p.id);
        put(readKey, read);
      }
    } else if (path === "/decision") {
      const r = requests.find((x) => x.id === p.id);
      check(
        role !== "employee" && r?.status === "Pending" && r.stage === role,
        "Request is not awaiting your review",
        403,
      );
      check(typeof p.approve === "boolean");
      r[role + "At"] = now;
      if (!p.approve) r.status = "Rejected";
      else if (role === "manager") r.stage = "hr";
      else r.status = "Approved";
    } else {
      check(role === "employee", "Employee access required", 403);
      if (path === "/task" || path === "/task-note") {
        const task = data.tasks.find((t) => t.id === p.id);
        check(task);
        task.history ??= [];
        if (path === "/task-note") {
          check(
            typeof p.text === "string" &&
              p.text.trim() &&
              p.text.length <= 2000,
          );
          task.history.unshift({ type: "note", at: now, text: p.text.trim() });
        } else {
          check(taskStates.includes(p.status));
          if (task.status !== p.status) {
            task.history.unshift({
              type: "status",
              at: now,
              from: task.status,
              to: p.status,
            });
            task.status = p.status;
          }
        }
      } else if (path === "/punch") {
        if (site) {
          const error = locationError(site, p.fix, now);
          check(!error, error, 403);
        }
        const active = shifts[0] && !shifts[0].end;
        check(p.out === !!active, "Attendance already changed", 409);
        if (active) shifts[0].end = now;
        else {
          check(
            !attendanceClosed(shifts, new Date(now)),
            "Attendance completed for today",
            409,
          );
          shifts.unshift({ start: now });
        }
      } else if (path === "/request") requests.unshift(create(p, requests));
      else if (path === "/cancel") {
        const r = requests.find((x) => x.id === p.id);
        check(r?.status === "Pending", "Request is no longer pending", 409);
        r.status = "Cancelled";
      } else check(false, "Unknown operation", 404);
    }
    put("data", data);
  }
  const employee = users.find((u) => u.role === "employee");
  return role === "employee"
    ? {
        ...data,
        site,
        announcements: data.announcements.map((a) => ({
          ...a,
          read: read.includes(a.id),
        })),
        profile: {
          employeeId: employee.employeeId,
          phone: employee.phone,
          email: employee.email,
          department: employee.department,
          branch: employee.branch,
          manager: users.find((u) => u.username === employee.manager)?.name,
        },
      }
    : {
        shifts: [],
        announcements: role === "hr" ? data.announcements : [],
        requests: requests.filter(
          (r) => r.stage === role && r.status === "Pending",
        ),
      };
}
http
  .createServer(async (req, res) => {
    const origin = req.headers.origin;
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Cache-Control", "no-store");
    try {
      check(
        !origin ||
          ["http://localhost:8081", "http://127.0.0.1:8081"].includes(origin),
        "Origin denied",
        403,
      );
      if (origin) res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader(
        "Access-Control-Allow-Headers",
        "Content-Type, Authorization",
      );
      res.setHeader("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
      if (req.method === "OPTIONS") return res.end();
      check(req.method === "POST" || req.url === "/health");
      let raw = "";
      req.setEncoding("utf8");
      for await (const chunk of req) {
        raw += chunk;
        check(raw.length <= 16384);
      }
      const body = JSON.parse(raw || "{}");
      check(body && typeof body === "object");
      res.end(
        JSON.stringify(
          handle(
            req.url,
            body,
            req.headers.authorization?.replace(/^Bearer /, ""),
          ),
        ),
      );
    } catch (e) {
      res.statusCode = e.status || 400;
      res.end(
        JSON.stringify({ error: e.status ? e.message : "Request failed" }),
      );
    }
  })
  .listen(Number(process.env.WAZEER_PORT || 4100), "127.0.0.1", () =>
    console.log("Wazeer API ready"),
  );
