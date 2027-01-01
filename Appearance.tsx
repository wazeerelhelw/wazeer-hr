import { useFonts } from "expo-font";
import React, { useContext, useState, useEffect, useMemo } from "react";
import {
  View,
  TouchableOpacity,
  Text,
  StyleSheet,
  StatusBar,
  Appearance,
  Platform,
} from "react-native";
import Storage from "@react-native-async-storage/async-storage";
import Icon from "@expo/vector-icons/Ionicons";
import { SafeAreaView } from "react-native-safe-area-context";
import { arabic } from "./arabic";
type Settings = { rtl: boolean; dark: boolean };
function build({ rtl, dark }: Settings) {
  const ink = dark ? "#f8f4ff" : "#201e30",
    purple = dark ? "#bebaff" : "#241465",
    green = dark ? "#66e1af" : "#007e43",
    muted = dark ? "#c5bad5" : "#5f6478",
    lav = dark ? "#29284b" : "#eceefd",
    line = dark ? "#383951" : "#e4e4ec",
    surface = dark ? "#1c1e32" : "white",
    canvas = dark ? "#101120" : "#f7f8fb",
    accent = dark ? "#45389b" : purple;
  const colors = {
    Leave: purple,
    Permission: green,
    Loan: dark ? "#ffd675" : "#966000",
  };
  const bg = {
    Leave: lav,
    Permission: dark ? "#143d36" : "#ddf8eb",
    Loan: dark ? "#44351c" : "#fff2cd",
  };
  const s = StyleSheet.create({
    row: {
      flexDirection: rtl ? "row-reverse" : "row",
      alignItems: "center",
      gap: 8,
    },
    card: {
      padding: 16,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: line,
      backgroundColor: surface,
      gap: 12,
    },
    input: {
      borderRadius: 12,
      padding: 12,
      fontFamily: "Plex",
      borderWidth: 1,
      borderColor: dark ? line : "#d6d6e1",
      backgroundColor: surface,
      color: ink,
      fontSize: 16,
      minHeight: 52,
      textAlign: rtl ? "right" : "left",
    },
    page: { padding: 18, gap: 16, paddingBottom: 40 },
    tile: {
      width: 44,
      height: 44,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 12,
    },
    divider: { borderBottomWidth: 1, borderColor: line, paddingBottom: 14 },
    logo: { backgroundColor: "#fff", paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 },
  });
  return {
    rtl,
    dark,
    s,
    colors,
    bg,
    ink,
    purple,
    green,
    muted,
    lav,
    line,
    surface,
    canvas,
    accent,
    tr: rtl ? arabic : (v: string) => v,
  };
}
const Toggle = React.createContext<(k: keyof Settings) => void>(() => {});
const Context = React.createContext<ReturnType<typeof build>>(null!);
export const useUI = () => useContext(Context);
const key = "wazeer-display-v1";
export function Display({ children }: { children: React.ReactNode }) {
  const [fonts, err] = useFonts({
    Plex: require("@expo-google-fonts/ibm-plex-sans-arabic/400Regular/IBMPlexSansArabic_400Regular.ttf"),
    PlexBold: require("@expo-google-fonts/ibm-plex-sans-arabic/600SemiBold/IBMPlexSansArabic_600SemiBold.ttf"),
  });
  const [prefs, set] = useState<Settings>({
    rtl: false,
    dark: Appearance.getColorScheme() === "dark",
  });
  const [ready, loaded] = useState(false);
  useEffect(() => {
    Storage.getItem(key)
      .then((v) => {
        if (v) {
          const p = JSON.parse(v);
          set({ rtl: !!p.rtl, dark: !!p.dark });
        }
      })
      .catch(() => {})
      .finally(() => loaded(true));
  }, []);
  const ui = useMemo(() => build(prefs), [prefs]);
  const { rtl, dark, s, ink, lav, canvas } = ui;
  useEffect(() => {
    if (ready) {
      Storage.setItem(key, JSON.stringify(prefs)).catch(() => {});
      if (Platform.OS !== "web")
        Appearance.setColorScheme(dark ? "dark" : "light");
    }
  }, [prefs, ready]);
  if (!ready || (!fonts && !err)) return null;
  return (
    <Context.Provider value={ui}>
      <SafeAreaView
        style={{ flex: 1, backgroundColor: canvas, direction: "ltr" }}
      >
        <StatusBar
          barStyle={dark ? "light-content" : "dark-content"}
          backgroundColor={canvas}
        />
        <Toggle.Provider
          value={(k) => set((prev) => ({ ...prev, [k]: !prev[k] }))}
        >
          {children}
        </Toggle.Provider>
      </SafeAreaView>
    </Context.Provider>
  );
}

export function Preferences({ profile = false }: { profile?: boolean }) {
  const toggle = useContext(Toggle);
  const { s, rtl, dark, ink, line, purple, surface, lav, accent } = useUI();
  const language = rtl ? "English" : "العربية";
  const mode = rtl
    ? dark
      ? "الوضع الفاتح"
      : "الوضع الداكن"
    : dark
      ? "Light mode"
      : "Dark mode";
  if (!profile)
    return (
      <View style={[s.row, { justifyContent: "flex-end", gap: 0 }]}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={language}
          onPress={() => toggle("rtl")}
          style={[s.row, { minHeight: 44, paddingHorizontal: 12 }]}
        >
          <Icon name="globe-outline" size={19} color={purple} />
          <Text style={{ color: ink, fontFamily: "PlexBold", fontSize: 15 }}>
            {language}
          </Text>
        </TouchableOpacity>
        <View style={{ height: 18, width: 1, backgroundColor: line }} />
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={mode}
          onPress={() => toggle("dark")}
          style={s.tile}
        >
          <Icon
            name={dark ? "sunny-outline" : "moon-outline"}
            size={21}
            color={purple}
          />
        </TouchableOpacity>
      </View>
    );
  return (
    <View style={s.card}>
      {(["rtl", "dark"] as const).map((k) => {
        const lang = k === "rtl";
        const label = lang
          ? rtl
            ? "اللغة"
            : "Language"
          : rtl
            ? "المظهر"
            : "Appearance";
        const options = lang
          ? ["English", "العربية"]
          : rtl
            ? ["فاتح", "داكن"]
            : ["Light", "Dark"];
        return (
          <View
            key={k}
            style={[
              s.row,
              { justifyContent: "space-between", flexWrap: "wrap" },
              lang && s.divider,
            ]}
          >
            <View style={s.row}>
              <Icon
                name={lang ? "globe-outline" : "contrast-outline"}
                size={20}
                color={purple}
              />
              <Text
                style={{ fontFamily: "PlexBold", color: ink, fontSize: 15 }}
              >
                {label}
              </Text>
            </View>
            <View
              style={[
                s.row,
                { gap: 0, padding: 3, backgroundColor: lav, borderRadius: 12 },
              ]}
            >
              {options.map((name, i) => {
                const active = (lang ? rtl : dark) === !!i;
                return (
                  <TouchableOpacity
                    key={name}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: active }}
                    onPress={() => {
                      if (!active) toggle(k);
                    }}
                    style={[
                      s.row,
                      {
                        gap: 5,
                        justifyContent: "center",
                        minWidth: 76,
                        minHeight: 44,
                        paddingHorizontal: 8,
                        borderRadius: 9,
                        backgroundColor: active ? accent : "transparent",
                      },
                    ]}
                  >
                    {!lang && (
                      <Icon
                        name={i ? "moon-outline" : "sunny-outline"}
                        size={16}
                        color={active ? "white" : purple}
                      />
                    )}
                    <Text
                      style={{
                        fontFamily: "PlexBold",
                        fontSize: 13,
                        color: active ? "white" : ink,
                      }}
                    >
                      {name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        );
      })}
    </View>
  );
}
