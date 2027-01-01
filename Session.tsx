import {demo,demoAccounts,localDemo} from "./Demo";
import { AnnouncementComposer } from "./Notifications";
import Icon from "@expo/vector-icons/Ionicons";
import { TouchableOpacity } from "react-native";
import { Preferences, useUI } from "./Appearance";
import React, { useState, useEffect, useRef } from "react";
import { View, ScrollView, Image, TextInput, Platform } from "react-native";
import { T, Button, DeveloperCredit } from "./ui";
import { Data } from "./model";
const endpoint =
  process.env.EXPO_PUBLIC_API_URL ||
  (Platform.OS === "android"
    ? "http://10.0.2.2:4100"
    : "http://127.0.0.1:4100");
export type Actions = {
  data: Data;
  send: (path: string, p: object, done?: (data: Data) => void) => void;
  logout: () => void;
};
export function Session({
  Employee,
}: {
  Employee: React.ComponentType<Actions>;
}) {
  const { s, muted, purple, tr, dark } = useUI();
  const [visible, reveal] = useState(false);
  const [role, setRole] = useState(""),
    [identifier, setIdentifier] = useState(demo?"employee":""),
    [password, enter] = useState(demoAccounts.employee||""),
    [token, auth] = useState(""),
    [error, warn] = useState(""),
    [data, set] = useState<Data>(),
    [busy, mark] = useState(false);
  const lock = useRef(false),
    sequence = useRef(0);
  function reset() {
    auth("");
    set(undefined);
    setIdentifier(demo?"employee":"");
    enter(demoAccounts.employee||"");
  }
  async function send(path: string, p: object, done?: (d: Data) => void) {
    if (lock.current) return;
    const seq = ++sequence.current;
    lock.current = path !== "state";
    if (path !== "state") mark(true);
    const controller = new AbortController(),
      timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const response = demo?await localDemo(path,p,token):await fetch(endpoint + "/" + path, {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify(p),
      });
      const result = await response.json();
      if (seq !== sequence.current) return;
      if (!response.ok) {
        if (response.status === 401) reset();
        warn(result.error);
        return;
      }
      warn("");
      if (path === "login") {
        setRole(
          result.role === "hr"
            ? "HR"
            : result.role === "manager"
              ? "Manager"
              : "Employee",
        );
        setIdentifier("");
        auth(result.token);
        reveal(false);
        enter("");
      } else if (path !== "logout") {
        set(result);
        done?.(result);
      }
    } catch {
      if (seq === sequence.current)
        warn("Cannot reach Wazeer API. Check the connection.");
    } finally {
      clearTimeout(timeout);
      if (seq === sequence.current) {
        if (path === "logout") reset();
        lock.current = false;
        mark(false);
      }
    }
  }
  useEffect(() => {
    if (token) {
      send("state", {});
      const timer = setInterval(() => send("state", {}), 5000);
      return () => clearInterval(timer);
    }
  }, [token]);
  const logout = () => send("logout", {});
  return (
    <View
      style={{ flex: 1, width: "100%", maxWidth: 540, alignSelf: "center" }}
    >
      {!!error && (
        <T color={dark ? "#ff9ea9" : "#a81934"} style={{ padding: 12 }}>
          {error}
        </T>
      )}
      {!token ? (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[s.page, { paddingTop: 16, gap: 20 }]}
        >
          <Preferences />
          {demo&&<View style={{gap:8}}>
            <T size={14} color={muted}>Offline demo · This device only</T>
            <View style={s.row}>{["employee","manager","hr"].map((name,i)=>
              <TouchableOpacity key={name} style={[s.tile,{flex:1,backgroundColor:identifier===name?purple:undefined}]} onPress={()=>{setIdentifier(name);enter(demoAccounts[name]);reveal(false)}}>
              <T bold size={13} color={identifier===name?(dark?"#161527":"white"):purple}>{["Employee","Manager","HR"][i]}</T>
              </TouchableOpacity>)}</View></View>}
          <View style={{ gap: 12, alignItems: "center", marginVertical: 16 }}>
            <View style={s.logo}>
            <Image
              source={require("./logo.png")}
              style={{ width: 120, height: 78 }}
              resizeMode="contain"
            />
            </View>
            <T size={25} bold>
              Welcome to Wazeer
            </T>
          </View>
          <View style={{ gap: 6 }}>
            <T size={14} bold>
              Username, email or phone number
            </T>
            <TextInput
              accessibilityLabel={tr("Username, email or phone number")}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="username"
              style={s.input}
              value={identifier}
              onChangeText={setIdentifier}
            />
          </View>
          <View style={{ gap: 6 }}>
            <T size={14} bold>
              Password
            </T>
            <View style={[s.input, s.row, { paddingVertical: 0 }]}>
              <TextInput
                accessibilityLabel={tr("Password")}
                secureTextEntry={!visible}
                autoComplete="current-password"
                autoCapitalize="none"
                style={[
                  s.input,
                  { flex: 1, borderWidth: 0, padding: 0, minHeight: 48 },
                ]}
                value={password}
                onChangeText={enter}
              />
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={tr(
                  visible ? "Hide password" : "Show password",
                )}
                style={s.tile}
                onPress={() => reveal(!visible)}
              >
                <Icon
                  name={visible ? "eye-off-outline" : "eye-outline"}
                  color={muted}
                  size={21}
                />
              </TouchableOpacity>
            </View>
          </View>
          <Button
            label={busy ? "Signing in…" : "Sign in"}
            disabled={busy || !identifier.trim() || !password}
            onPress={() =>
              send("login", { identifier: identifier.trim(), password })
            }
          />
          <DeveloperCredit />
        </ScrollView>
      ) : !data ? (
        <Button label="Sign out" onPress={logout} />
      ) : role === "Employee" ? (
        <Employee data={data} send={send} logout={logout} />
      ) : (
        <ScrollView contentContainerStyle={s.page}>
          <Preferences />
          <T bold size={26}>
            {role} approvals
          </T>
          {role === "HR" && <AnnouncementComposer send={send} busy={busy} />}
          <T color={muted}>{data.requests.length} pending review</T>
          {data.requests.map((r) => (
            <View key={r.id} style={s.card}>
              <T color={purple} bold>
                Omar Ahmed
              </T>
              <T size={21} bold>
                {r.title}
              </T>
              <T>{r.details}</T>
              <T raw>{r.reason}</T>
              <Button
                disabled={busy}
                label="Approve"
                onPress={() => send("decision", { id: r.id, approve: true })}
              />
              <Button
                disabled={busy}
                label="Reject"
                light
                onPress={() => send("decision", { id: r.id, approve: false })}
              />
            </View>
          ))}
          <Button label="Sign out" light onPress={logout} />
        </ScrollView>
      )}
    </View>
  );
}
