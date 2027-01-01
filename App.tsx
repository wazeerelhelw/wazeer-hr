import { PunchControl } from "./PunchControl";
import ShiftPanel from "./ShiftPanel";
import { DeveloperCredit } from "./ui";
import { attendanceClosed } from "./model";
import { Preferences } from "./Appearance";
import { useUI, Display } from "./Appearance";
import React, { useState, useEffect, useRef } from "react";
import {
  BackHandler,
  Alert,
  View,
  ScrollView,
  TouchableOpacity,
  Image,
  KeyboardAvoidingView,
  Platform,
  Modal,
  StatusBar,
  ActivityIndicator,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { Session, Actions } from "./Session";
import Icon from "@expo/vector-icons/Ionicons";
import { Data, RequestItem, Kind, time, day, duration } from "./model";
import { T, Button, Choices, kinds, icons } from "./ui";
import Form from "./Form";
import Notifications from "./Notifications";
import AttendanceHistory from "./AttendanceHistory";
import AssignedTasks from "./AssignedTasks";
const tabs = ["Home", "Attendance", "Tasks", "Requests", "Profile"] as const;
const symbols = [
  "home",
  "calendar",
  "checkbox",
  "documents",
  "person",
] as const;

function EmployeeAvatar() {
  return (
    <Image
      source={require("./avatar.jpg")}
      style={{ width: 44, height: 44, borderRadius: 22 }}
      resizeMode="cover"
      accessible={false}
    />
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <Display>
        <Session Employee={Main} />
      </Display>
    </SafeAreaProvider>
  );
}
function Main({ data, send, logout }: Actions) {
  const {
    s,
    bg,
    colors,
    purple,
    green,
    lav,
    line,
    muted,
    ink,
    surface,
    rtl,
    tr,
  } = useUI();
  const [tab, go] = useState<(typeof tabs)[number]>("Home"),
    [form, open] = useState<Kind>(),
    [review, setReview] = useState(false),
    [detail, show] = useState<number>(),
    [menu, toggle] = useState(false),
    [filter, select] = useState("All"),
    [now, tick] = useState(new Date());
  const scroll = useRef<ScrollView>(null);
  useEffect(() => {
    const id = setInterval(() => tick(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  const item = data.requests.find((r) => r.id === detail);
  function back() {
    if (review) setReview(false);
    else if (form) open(undefined);
    else if (item) show(undefined);
    else if (tab !== "Home") go("Home");
    else return false;
    return true;
  }
  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
    const sub = BackHandler.addEventListener("hardwareBackPress", back);
    return () => sub.remove();
  }, [review, form, detail, tab]);

  const home = tab === "Home",
    latest = data.shifts[0],
    active = latest && !latest.end;
  const today = data.shifts.filter(
    (x) => day(new Date(x.start)) === day(now) || !x.end,
  );
  const elapsed = today.reduce(
    (n, x) => n + Math.max(0, (x.end ?? +now) - x.start),
    0,
  );
  const closed = !active && attendanceClosed(today, now);
  const action = closed ? (
    <View style={[s.row, { minHeight: 48, justifyContent: "center" }]}>
      <Icon name="checkmark-circle" color="#91f4cb" size={22} />
      <T bold color="white">
        Attendance completed for today
      </T>
    </View>
  ) : (
    <PunchControl
      key={JSON.stringify([data.site, !!active])}
      site={data.site}
      out={!!active}
      submit={(fix) =>
        send("punch", { out: !!active, fix }, () => go("Attendance"))
      }
    />
  );
  const balance =
    14 -
    data.requests.reduce(
      (n, r) =>
        n +
        (r.title === "Annual leave" &&
        !["Cancelled", "Rejected"].includes(r.status)
          ? (r.days ?? 0)
          : 0),
      0,
    );
  function tile(k: Kind) {
    return (
      <View style={[s.tile, { backgroundColor: bg[k] }]}>
        <Icon name={icons[k]} size={26} color={colors[k]} />
      </View>
    );
  }
  const list = home
    ? data.requests.slice(0, 3)
    : data.requests.filter((r) => filter === "All" || filter === r.status);
  function badge(r: RequestItem) {
    return (
      <T
        bold
        size={12}
        style={{
          paddingHorizontal: 8,
          paddingVertical: 4,
          borderRadius: 8,
          backgroundColor:
            r.status === "Pending"
              ? bg.Loan
              : r.status === "Approved"
                ? bg.Permission
                : lav,
        }}
        color={
          r.status === "Pending"
            ? colors.Loan
            : r.status === "Approved"
              ? green
              : purple
        }
      >
        {r.status}
      </T>
    );
  }
  const title = review
    ? "Review loan"
    : form
      ? "Request " + form.toLowerCase()
      : item
        ? "Request details"
        : tab === "Requests"
          ? "My requests"
          : tab === "Tasks"
            ? "Assigned tasks"
            : tab;
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={{ flex: 1 }}
    >
      <ScrollView
        ref={scroll}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={s.page}
      >
        {home && !form && !item ? (
          <View style={[s.row, { justifyContent: "space-between" }]}>
            <View style={s.logo}>
            <Image
              source={require("./logo.png")}
              resizeMode="contain"
              style={{ width: 80, height: 52 }}
            />
            </View>
            <View style={s.row}>
              <Notifications
                announcements={data.announcements ?? []}
                send={send}
                requests={data.requests}
                onSelect={show}
              />
              <TouchableOpacity
                accessibilityLabel={tr("My profile")}
                onPress={() => go("Profile")}
                style={[s.tile, { backgroundColor: lav, borderRadius: 30 }]}
              >
                <EmployeeAvatar />
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View style={s.row}>
            <TouchableOpacity
              accessibilityLabel={tr("Back")}
              onPress={back}
              hitSlop={12}
            >
              <Icon
                name={rtl ? "arrow-forward" : "arrow-back"}
                size={26}
                color={ink}
              />
            </TouchableOpacity>
            <T size={23} bold>
              {title}
            </T>
          </View>
        )}
        {form ? (
          <Form
            kind={form}
            balance={balance}
            review={review}
            setReview={setReview}
            submit={(r) => {
              send("request", r, (next) => {
                open(undefined);
                setReview(false);
                go("Requests");
                select("All");
                show(next.requests[0].id);
              });
            }}
          />
        ) : item ? (
          <>
            <View style={s.card}>
              <View style={s.row}>
                {tile(item.kind)}
                <T style={{ flex: 1 }} bold>
                  {item.title}
                </T>
                {badge(item)}
              </View>
              <T style={{ lineHeight: 26 }}>{item.details}</T>
              {!!item.reason && <T raw>{item.reason}</T>}
            </View>
            <T bold size={21}>
              Approval progress
            </T>
            <View style={s.card}>
              <T color={green} bold>
                ✓ Submitted · {day(new Date(item.id))}
              </T>
              {item.status === "Cancelled" ? (
                <T>Cancelled</T>
              ) : (
                <>
                  <T bold>
                    Manager review ·{" "}
                    {item.stage === "manager" ? item.status : "Approved"}
                  </T>
                  <T color={muted}>
                    HR review ·{" "}
                    {item.stage === "hr"
                      ? item.status
                      : item.status === "Rejected"
                        ? "Skipped"
                        : "Waiting"}
                  </T>
                </>
              )}
            </View>
            {item.status === "Pending" && (
              <Button
                light
                label="Cancel request"
                onPress={() => {
                  const cancel = () => send("cancel", { id: item.id });
                  if (Platform.OS === "web") {
                    if (window.confirm(tr("Cancel this request?"))) cancel();
                  } else
                    Alert.alert(tr("Cancel this request?"), undefined, [
                      { text: tr("Keep") },
                      { text: tr("Cancel request"), onPress: cancel },
                    ]);
                }}
              />
            )}
          </>
        ) : (
          <>
            {home && (
              <>
                <View>
                  <T size={23} bold>
                    Good{" "}
                    {now.getHours() < 12
                      ? "morning"
                      : now.getHours() < 18
                        ? "afternoon"
                        : "evening"}
                    , Omar
                  </T>
                  <T color={muted}>
                    {now.toLocaleDateString(rtl ? "ar-EG" : "en-US", {
                      weekday: "long",
                      day: "numeric",
                      month: "long",
                    })}
                  </T>
                </View>
                <ShiftPanel
                  siteName={
                    data.site && "name" in data.site
                      ? data.site.name
                      : undefined
                  }
                  now={now}
                  shifts={today}
                  elapsed={elapsed}
                  action={action}
                />
                <T bold size={21}>
                  Quick actions
                </T>
                <View style={[s.row, s.card, { padding: 4, gap: 0 }]}>
                  {kinds.map((k) => (
                    <TouchableOpacity
                      key={k}
                      accessibilityRole="button"
                      accessibilityLabel={tr("Request " + k.toLowerCase())}
                      onPress={() => open(k)}
                      style={{
                        flex: 1,
                        alignItems: "center",
                        gap: 6,
                        paddingVertical: 12,
                        borderColor: line,
                        ...(k === "Permission"
                          ? { borderLeftWidth: 1, borderRightWidth: 1 }
                          : {}),
                      }}
                    >
                      <Icon name={icons[k]} color={purple} size={24} />
                      <T bold size={14}>
                        {k}
                      </T>
                    </TouchableOpacity>
                  ))}
                </View>
                <View style={[s.row, { justifyContent: "space-between" }]}>
                  <T bold size={18}>
                    Recent requests
                  </T>
                  <TouchableOpacity
                    onPress={() => {
                      select("All");
                      go("Requests");
                    }}
                  >
                    <T size={14} bold color={purple}>
                      See all
                    </T>
                  </TouchableOpacity>
                </View>
              </>
            )}
            {tab === "Requests" && (
              <>
                <Button
                  label="New request"
                  icon="add"
                  onPress={() => toggle(true)}
                />
                <ScrollView horizontal showsHorizontalScrollIndicator={false}
                  style={{flexGrow:0}} contentContainerStyle={{flexGrow:1,direction:rtl?"rtl":"ltr"}}>
                <View style={{flexGrow:1,direction:"ltr"}}>
                <Choices compact
                  items={[
                    "All",
                    "Pending",
                    "Approved",
                    "Rejected",
                    "Cancelled",
                  ]}
                  value={filter}
                  select={select}
                />
                </View>
                </ScrollView>
              </>
            )}
            {(home || tab === "Requests") && (
              <View style={s.card}>
                {!list.length && (
                  <View style={[s.row, { paddingVertical: 6 }]}>
                    <Icon name="documents-outline" color={muted} size={22} />
                    <T style={{ flex: 1 }} size={14} color={muted}>
                      {home
                        ? "Requests will appear here once submitted."
                        : "No requests to show."}
                    </T>
                  </View>
                )}
                {list.map((r, index) => (
                  <TouchableOpacity
                    key={r.id}
                    style={[
                      s.row,
                      { minHeight: 48 },
                      index < list.length - 1 && s.divider,
                    ]}
                    onPress={() => show(r.id)}
                  >
                    {tile(r.kind)}
                    <View style={{ flex: 1, gap: 4 }}>
                      <T bold>{r.title}</T>
                      <T size={13} color={muted}>
                        {day(new Date(r.id))}
                      </T>
                    </View>
                    {badge(r)}
                    <Icon
                      color={muted}
                      name={rtl ? "chevron-back" : "chevron-forward"}
                      size={16}
                    />
                  </TouchableOpacity>
                ))}
              </View>
            )}
            {tab === "Attendance" && (
              <>
                <View
                  style={[
                    s.row,
                    { justifyContent: "space-between", flexWrap: "wrap" },
                  ]}
                >
                  <T bold>{day(now)}</T>
                  <T size={14} color={active ? green : muted}>
                    {active
                      ? "● Checked in"
                      : closed
                        ? "Checked out"
                        : "Ready to check in"}
                  </T>
                </View>
                <ShiftPanel
                  siteName={
                    data.site && "name" in data.site
                      ? data.site.name
                      : undefined
                  }
                  summary
                  now={now}
                  shifts={today}
                  elapsed={elapsed}
                  action={action}
                />
                <AttendanceHistory shifts={data.shifts} now={now} />
              </>
            )}
            {tab === "Tasks" && (
              <AssignedTasks tasks={data.tasks ?? []} send={send} now={now} />
            )}
            {tab === "Profile" && (
              <>
                <View style={s.card}>
                  <View style={[s.row, s.divider]}>
                    <View
                      style={[
                        s.tile,
                        { borderRadius: 24, backgroundColor: lav },
                      ]}
                    >
                      <EmployeeAvatar />
                    </View>
                    <View>
                      <T bold size={20}>
                        Omar Ahmed
                      </T>
                      <T color={muted} size={14}>
                        Employee
                      </T>
                    </View>
                  </View>
                  {data.profile &&
                    (
                      [
                        ["Employee ID", data.profile.employeeId],
                        ["Department", data.profile.department],
                        ["Branch", data.profile.branch],
                        ["Direct manager", data.profile.manager],
                      ] as const
                    ).map(([label, value]) =>
                      value ? (
                        <View
                          key={label}
                          style={[
                            s.row,
                            {
                              justifyContent: "space-between",
                              flexWrap: "wrap",
                            },
                          ]}
                        >
                          <T color={muted} size={14}>
                            {label}
                          </T>
                          <T bold raw>
                            {label === "Employee ID" ? value : tr(value)}
                          </T>
                        </View>
                      ) : null,
                    )}
                  <View
                    style={[
                      s.row,
                      { justifyContent: "space-between", flexWrap: "wrap" },
                    ]}
                  >
                    <T color={muted} size={14}>
                      Work schedule
                    </T>
                    <T bold>
                      {time(new Date(new Date(now).setHours(9, 0)))} –{" "}
                      {time(new Date(new Date(now).setHours(17, 0)))}
                    </T>
                  </View>
                </View>
                {data.profile && (
                  <View style={s.card}>
                    <T bold>Contact information</T>
                    {(
                      [
                        ["Phone", data.profile.phone],
                        ["Email", data.profile.email],
                      ] as const
                    ).map(([label, value]) => (
                      <View
                        key={label}
                        style={[
                          s.row,
                          { justifyContent: "space-between", flexWrap: "wrap" },
                        ]}
                      >
                        <T color={muted} size={14}>
                          {label}
                        </T>
                        <T raw style={{ writingDirection: "ltr" }}>
                          {value}
                        </T>
                      </View>
                    ))}
                  </View>
                )}
                <View style={s.card}>
                  <T bold>Annual leave available · {balance} days</T>
                  <T size={14} color={muted}>
                    Local workspace · Pending annual leave reserves calendar
                    days.
                  </T>
                </View>
                <T bold size={18}>
                  Preferences
                </T>
                <Preferences profile />
                <Button
                  label="Sign out"
                  icon="log-out-outline"
                  light
                  onPress={logout}
                />
                <DeveloperCredit />
              </>
            )}
          </>
        )}
      </ScrollView>
      {!form && !item && (
        <View
          style={[
            s.row,
            {
              paddingVertical: 6,
              backgroundColor: surface,
              borderTopWidth: 1,
              borderColor: line,
            },
          ]}
        >
          {tabs.map((v, i) => (
            <TouchableOpacity
              key={v}
              accessibilityRole="tab"
              accessibilityState={{ selected: tab === v }}
              accessibilityLabel={tr(v)}
              onPress={() => go(v)}
              style={{
                flex: 1,
                alignItems: "center",
                gap: 3,
                minHeight: 50,
                justifyContent: "center",
              }}
            >
              <Icon
                name={
                  tab === v
                    ? symbols[i]
                    : (
                        [
                          "home-outline",
                          "calendar-outline",
                          "checkbox-outline",
                          "documents-outline",
                          "person-outline",
                        ] as const
                      )[i]
                }
                size={22}
                color={tab === v ? purple : muted}
              />
              <T size={12} color={v === tab ? purple : muted} bold={v === tab}>
                {v}
              </T>
            </TouchableOpacity>
          ))}
        </View>
      )}
      <Modal
        visible={menu}
        transparent
        animationType="slide"
        onRequestClose={() => toggle(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: "#190d3b77",
            justifyContent: "flex-end",
          }}
        >
          <TouchableOpacity
            accessibilityLabel={tr("Dismiss")}
            style={{ flex: 1 }}
            onPress={() => toggle(false)}
          />
          <View
            style={[
              s.page,
              {
                backgroundColor: surface,
                borderTopLeftRadius: 28,
                borderTopRightRadius: 28,
              },
            ]}
          >
            <T bold size={22}>
              New request
            </T>
            {kinds.map((k, i) => (
              <TouchableOpacity
                key={k}
                style={[s.card, s.row]}
                onPress={() => {
                  toggle(false);
                  open(k);
                }}
              >
                {tile(k)}
                <View style={{ flex: 1 }}>
                  <T bold>{k}</T>
                  <T color={muted} size={14}>
                    {
                      [
                        "Take time off",
                        "Arrive late or leave early",
                        "Request a salary loan",
                      ][i]
                    }
                  </T>
                </View>
                <Icon
                  color={muted}
                  name={rtl ? "chevron-back" : "chevron-forward"}
                  size={20}
                />
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}
