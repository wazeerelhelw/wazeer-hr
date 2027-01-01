import React from "react";
import { View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Icon from "@expo/vector-icons/Ionicons";
import Svg, { Path } from "react-native-svg";
import { useUI } from "./Appearance";
import { T } from "./ui";
import { time, duration, Shift } from "./model";

function Skyline() {
  const { rtl } = useUI();
  return (
    <Svg
      width={156}
      height={109}
      viewBox="0 0 156 109"
      style={{
        position: "absolute",
        top: 0,
        [rtl ? "left" : "right"]: 0,
        transform: [{ scaleX: rtl ? -1 : 1 }],
      }}
    >
      <Path
        fill="#918be1"
        opacity={0.16}
        d="M0 109V92h13V75h10v12h15V58h8V47h4v11h7v33h4V77h14V62h15v19h18V49h12v19h9V52h17v26h10v31Z"
      />
      <Path
        stroke="#cdcaff"
        strokeWidth={1.25}
        opacity={0.48}
        fill="none"
        d="M0 108H156M12 108V98H26V87H38V108M44 108L60 42L76 108M49 90L72 93M52 78L69 81M56 63H65M60 42V30M83 108V78H93V108M99 108L103 19L129 19L133 108M104 22Q116 68 128 22M104 22H128M116 45V108M139 108V69L155 63V108M140 79H155M140 88H155M140 97H155"
      />
    </Svg>
  );
}
export default function ShiftPanel({
  siteName,
  now,
  shifts,
  elapsed,
  action,
  summary = false,
}: {
  siteName?: string;
  now: Date;
  shifts: Shift[];
  elapsed: number;
  action: React.ReactNode;
  summary?: boolean;
}) {
  const { s, rtl } = useUI();
  const latest = shifts[0];
  const active = latest && !latest.end;
  return (
    <LinearGradient
      start={{ x: rtl ? 1 : 0, y: 0 }}
      end={{ x: rtl ? 0 : 1, y: 0.65 }}
      colors={["#1b104d", "#302078"]}
      style={{ borderRadius: 18, overflow: "hidden", padding: 18, gap: 16 }}
    >
      <Skyline />
      <View style={{ gap: 2 }}>
        <View style={[s.row, { gap: 6 }]}>
          <Icon
            name={summary ? "time-outline" : "location-outline"}
            color="#e0d9ff"
            size={16}
          />
          <T color="#eeeaff" size={14}>
            {summary ? "Hours worked" : siteName || "Head office"}
          </T>
        </View>
        <T
          color="white"
          size={34}
          bold
          style={{ fontVariant: ["tabular-nums"] }}
        >
          {summary ? duration(elapsed) : time(now)}
        </T>
      </View>
      <View
        style={[
          s.row,
          {
            borderTopColor: "#ffffff35",
            borderTopWidth: 1,
            paddingTop: 12,
            gap: 0,
          },
        ]}
      >
        {[
          ["Clock-in time", latest ? time(new Date(latest.start)) : "—"],
          [
            "Clock-out time",
            latest?.end ? time(new Date(latest.end)) : active ? "Ongoing" : "—",
          ],
          [
            summary ? "Shift ends" : "Hours worked",
            summary
              ? time(new Date(new Date(now).setHours(17, 0, 0, 0)))
              : duration(elapsed),
          ],
        ].map(([label, value], i) => (
          <View
            key={label}
            style={{
              flex: 1,
              alignItems: "center",
              gap: 3,
              ...(i === 1
                ? {
                    borderColor: "#ffffff30",
                    borderLeftWidth: 1,
                    borderRightWidth: 1,
                  }
                : {}),
            }}
          >
            <T size={12} color="#e4defe">
              {label}
            </T>
            <T size={15} bold color={active && i === 1 ? "#91f4cb" : "white"}>
              {value}
            </T>
          </View>
        ))}
      </View>
      {action}
    </LinearGradient>
  );
}
