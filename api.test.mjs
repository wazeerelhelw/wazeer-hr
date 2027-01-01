import { spawn } from "node:child_process";
import { once } from "node:events";
import { writeFileSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
const dir = mkdtempSync(join(tmpdir(), "wazeer-test-"));
const file = join(dir, "sites.json");
const config = {
  sites: { hq: { name: "HQ", latitude: 30, longitude: 31, radius: 100 } },
  assignments: {},
};
const assign = (value) =>
  writeFileSync(file, JSON.stringify({ ...config, assignments: value }));
assign({});
const child = spawn(
  process.execPath,
  ["--experimental-strip-types", "server.mjs"],
  {
    env: {
      ...process.env,
      LOCALAPPDATA: dir,
      WAZEER_PORT: "4141",
      WAZEER_LOCATIONS: file,
    },
    stdio: ["ignore", "pipe", "inherit"],
  },
);
try {
  await Promise.race([
    once(child.stdout, "data"),
    once(child, "exit").then(() => {
      throw Error("Server failed");
    }),
  ]);
  const tokens = {};
  async function post(role, path, p = {}, expected = 200) {
    const res = await fetch("http://127.0.0.1:4141/" + path, {
      method: "POST",
      headers: { Authorization: "Bearer " + tokens[role] },
      body: JSON.stringify(p),
    });
    assert.equal(res.status, expected, path);
    return res.json();
  }
  await post("employee", "state", {}, 401);
  for (const line of readFileSync(
    join(dir, "WazeerHR", "demo-logins.txt"),
    "utf8",
  ).split("\n")) {
    const [role, password] = line.split(" ");
    const login = await post(role, "login", { identifier: role, password });
    assert.equal(login.role, role);
    tokens[role] = login.token;
    assert.equal(
      (
        await post(role, "login", {
          identifier: role.toUpperCase() + "@wazeer.test",
          password,
        })
      ).role,
      role,
    );
    if (role === "employee") {
      assert.equal(
        (
          await post(role, "login", {
            identifier: "+١ (٢٠٢) ٥٥٥-٠١٠١",
            role: "hr",
            password,
          })
        ).role,
        "employee",
      );
      await post(role, "login", { role, password }, 401);
      await post(role, "login", { identifier: "unknown", password }, 401);
      await post(role, "login", { identifier: role, password: "wrong" }, 401);
    }
  }
  const employee = (...args) => post("employee", ...args);
  const announcement = { title: "Test", body: "First line\nSecond line" };
  await employee("announce", announcement, 403);
  await post("manager", "announce", announcement, 403);
  await post("hr", "announce", announcement);
  const notice = (await employee("state")).announcements[0];
  assert.equal(notice.read, false);
  assert.equal(notice.body, announcement.body);
  await employee("read-announcement", { id: notice.id });
  assert.equal((await employee("state")).announcements[0].read, true);
  const profile = (await employee("state")).profile;
  assert.equal(profile.manager, "Karim Hassan");
  assert.equal(profile.branch, "Head office");
  assert.equal((await post("hr", "state")).profile, undefined);
  const change = { id: 2, status: "Completed" };
  await post("manager", "task", change, 403);
  await employee("task", { ...change, status: "Unknown" }, 400);
  await employee("task", { ...change, id: 999 }, 400);
  const note = { id: 2, text: "جهزت التقرير\nوراجعت الأرقام", at: 1 };
  await post("manager", "task-note", note, 403);
  await employee("task-note", { id: 2, text: " " }, 400);
  await employee("task-note", note);
  await employee("task", change);
  await employee("task", change);
  const history = (await employee("state")).tasks.find(
    (t) => t.id === 2,
  ).history;
  assert.equal(history.length, 2);
  assert.equal(history[1].text, note.text);
  assert.ok(history[1].at > 1 && history[0].at >= history[1].at);
  assert.equal(history[0].from, "To do");
  assert.equal(history[0].to, "Completed");
  assert.equal(
    (await employee("state")).tasks.find((t) => t.id === 2).status,
    "Completed",
  );

  if (process.env.TEST_UNRESTRICTED) {
    await employee("punch", { out: false });
    await employee("punch", { out: true });
  } else {
    assign({ employee: "missing" });
    await employee("punch", { out: false }, 403);
    config.sites.branch = { ...config.sites.hq, name: "Branch", longitude: 30 };
    assign({ employee: ["hq", "branch"] });
    const fix = {
      latitude: 30,
      longitude: 31,
      accuracy: 5,
      timestamp: Date.now(),
      mocked: false,
      platform: "android",
    };
    for (const invalid of [
      undefined,
      { ...fix, latitude: 31 },
      { ...fix, mocked: true },
      { ...fix, mocked: undefined },
      { ...fix, platform: "web" },
      { ...fix, accuracy: 120 },
      { ...fix, timestamp: 1 },
    ]) {
      await employee("punch", { out: false, fix: invalid }, 403);
    }
    await employee("punch", { out: false, fix });
    await employee("punch", { out: true, fix: { ...fix, longitude: 32 } }, 403);
    await employee("punch", { out: true, fix: { ...fix, mocked: true } }, 403);
    await employee("punch", { out: false, fix }, 409);
    await employee("punch", {
      out: true,
      fix: { ...fix, longitude: 30, platform: "ios" },
    });
  }
  assign({});

  await employee("punch", { out: false }, 409);
  assert.ok((await employee("state")).shifts[0].end);
  await employee("punch", { out: true }, 409);
  await employee("punch", { out: false }, 409);
  assert.equal((await employee("state")).shifts.length, 1);
  const loan = {
    kind: "Loan",
    amount: 6000,
    term: 6,
    consent: true,
    reason: "Test",
  };
  const { id } = (await employee("request", loan)).requests[0];
  await post("hr", "decision", { id, approve: true }, 403);
  await employee("decision", { id, approve: true }, 403);
  await post("manager", "decision", { id, approve: true });
  assert.equal((await post("hr", "state")).requests[0].id, id);
  await post("hr", "decision", { id, approve: true });
  assert.equal((await employee("state")).requests[0].status, "Approved");
  const leave = {
    kind: "Leave",
    title: "Annual leave",
    start: "2099-01-01T00:00",
    end: "2099-01-14T00:00",
    reason: "",
  };
  const r = (await employee("request", leave)).requests[0];
  await employee("request", leave, 400);
  await employee("cancel", { id: r.id });
  await employee("request", leave);
  const permission = (
    await employee("request", {
      kind: "Permission",
      title: "Early departure",
      start: "2099-01-01T15:00",
      end: "2099-01-01T17:00",
      reason: "Appointment",
    })
  ).requests[0];
  await post("manager", "decision", { id: permission.id, approve: false });
  assert.equal((await employee("state")).requests[0].status, "Rejected");
  await employee("logout");
  await employee("state", {}, 401);
  console.log("API integration checks passed");
} finally {
  if (child.exitCode === null) {
    const done = once(child, "exit");
    child.kill();
    await done;
  }
  rmSync(dir, { recursive: true, force: true });
}
