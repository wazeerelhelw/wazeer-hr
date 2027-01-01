import { useUI } from "./Appearance";
import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import Icon from "@expo/vector-icons/Ionicons";
export const kinds = ["Leave", "Permission", "Loan"] as const;
export const icons = {
  Leave: "calendar-outline",
  Permission: "time-outline",
  Loan: "wallet-outline",
} as const;
export function T({
  children,
  size = 16,
  color,
  raw = false,
  bold = false,
  style,
}: {
  children: React.ReactNode;
  size?: number;
  color?: string;
  raw?: boolean;
  bold?: boolean;
  style?: import("react-native").StyleProp<import("react-native").TextStyle>;
}) {
  const { rtl, tr, ink } = useUI();
  return (
    <Text
      style={[
        {
          fontSize: size,
          color: color ?? ink,
          writingDirection: rtl ? "rtl" : "ltr",
          textAlign: rtl ? "right" : "left",
          fontFamily: bold ? "PlexBold" : "Plex",
          lineHeight: Math.ceil(size * 1.43),
        },
        style,
      ]}
    >
      {raw || !rtl ? children : tr(React.Children.toArray(children).join(""))}
    </Text>
  );
}
export function DeveloperCredit() {
  const { rtl, muted, line } = useUI();
  return (
    <View style={{ marginTop: 12, paddingTop: 16, borderTopWidth: 1, borderColor: line }}>
      <T raw size={13} color={muted} style={{ textAlign: "center" }}>
        {rtl ? "تطوير أ. حافظ رحيم · وزير الحلو" : "Developed by Mr. Hafez Rahim · Wazeer El Helw"}
      </T>
    </View>
  );
}

export function Button({
  label,
  onPress,
  light = false,
  disabled = false,
  icon,
}: {
  label: string;
  onPress: () => void;
  light?: boolean;
  disabled?: boolean;
  icon?: React.ComponentProps<typeof Icon>["name"];
}) {
  const { s, purple, surface, accent } = useUI();
  const color = light ? "#241465" : "white";
  return (
    <TouchableOpacity
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={[
        s.row,
        {
          justifyContent: "center",
          backgroundColor: light ? "white" : accent,
          borderRadius: 12,
          minHeight: 48,
          opacity: disabled ? 0.45 : 1,
        },
      ]}
    >
      {icon && <Icon name={icon} size={22} color={color} />}
      <T bold color={color}>
        {label}
      </T>
    </TouchableOpacity>
  );
}
export function Choices({
  compact = false,
  items,
  value,
  select,
}: {
  items: readonly string[];
  compact?: boolean;
  value: string;
  select: (v: string) => void;
}) {
  const { s, purple, lav, accent } = useUI();
  return (
    <View style={[s.row, { flexWrap: compact ? "nowrap" : "wrap", gap: compact ? 4 : 6 }]}>
      {items.map((i) => (
        <TouchableOpacity
          key={i}
          accessibilityRole="button"
          accessibilityState={{ selected: i === value }}
          onPress={() => select(i)}
          style={{
            minHeight: 44,
            justifyContent: "center",
            paddingHorizontal: compact ? 6 : 12,
            minWidth: compact ? 44 : undefined,
            flexGrow: compact ? 1 : 0,
            alignItems: "center",
            borderRadius: 10,
            backgroundColor: i === value ? accent : lav,
          }}
        >
          <T bold size={compact ? 12 : 14} color={i === value ? "white" : purple}>
            {i}
          </T>
        </TouchableOpacity>
      ))}
    </View>
  );
}
