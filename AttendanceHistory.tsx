import React from "react";
import { TouchableOpacity, View } from "react-native";
import Icon from "@expo/vector-icons/Ionicons";
import { useUI } from "./Appearance";
import { Shift, day, time, duration } from "./model";
import { T } from "./ui";

export default function AttendanceHistory({
  shifts,
  now,
}: {
  shifts: Shift[];
  now: Date;
}) {
  const { s, purple, green, muted, lav, line, bg, rtl, tr } = useUI();
  const current = +new Date(now.getFullYear(), now.getMonth(), 1);
  const [selected, setSelected] = React.useState<number>();
  const startMonth = selected ?? current;
  const month = new Date(startMonth);
  const adjacent = (step: number) =>
    +new Date(month.getFullYear(), month.getMonth() + step, 1);
  const next = adjacent(1);
  const records = shifts.filter(({ start }) => start >= startMonth && start < next);

  function arrow(step: -1 | 1) {
    const disabled = step === 1 && startMonth >= current;
    return (
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={tr(step === 1 ? "Next month" : "Previous month")}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={() => {
          const target = adjacent(step);
          setSelected(target === current ? undefined : target);
        }}
        style={[s.tile, { width: 44, height: 44, opacity: disabled ? 0.35 : 1 }]}
      >
        <Icon
          name={(step === 1) !== rtl ? "chevron-forward" : "chevron-back"}
          color={purple}
          size={22}
        />
      </TouchableOpacity>
    );
  }
  return (
    <View style={{ gap: 12 }}>
      <T bold size={20}>
        Attendance history
      </T>
      <View style={[s.row, { backgroundColor: lav, borderRadius: 14 }]}>
        {arrow(-1)}
        <T raw bold color={purple} style={{ flex: 1, textAlign: "center" }}>
          {month.toLocaleDateString(rtl ? "ar-EG" : "en-US", {
            month: "long",
            year: "numeric",
          })}
        </T>
        {arrow(1)}
      </View>
      {!records.length && (
        <View style={[s.card, { alignItems: "center" }]}>
          <Icon name="calendar-outline" size={24} color={muted} />
          <T color={muted}>No attendance records this month</T>
        </View>
      )}
      {records.map(({ start, end }) => {
        const date = new Date(start);
        const finish = end ? new Date(end) : null;
        const total = duration(Math.max(0, (end ?? +now) - start));
        return (
          <View key={start} style={s.card}>
            <View style={[s.row, s.divider]}>
              <View
                style={[
                  s.tile,
                  {
                    width: 38,
                    height: 38,
                    borderRadius: 12,
                    backgroundColor: lav,
                  },
                ]}
              >
                <Icon name="calendar-outline" size={20} color={purple} />
              </View>
              <View style={{ flex: 1, gap: 3 }}>
                <T bold size={15}>
                  {day(date)}
                </T>
                <T size={13} color={muted}>
                  {date.toLocaleDateString(rtl ? "ar-EG" : "en-US", {
                    weekday: "long",
                  })}
                </T>
              </View>
              <View
                style={[
                  s.row,
                  {
                    gap: 5,
                    paddingHorizontal: 10,
                    paddingVertical: 6,
                    borderRadius: 14,
                    backgroundColor: bg.Permission,
                  },
                ]}
              >
                <Icon
                  name={finish ? "time-outline" : "timer-outline"}
                  size={16}
                  color={green}
                />
                <T size={14} bold color={green}>
                  {total}
                </T>
              </View>
            </View>
            <View style={[s.row, { alignItems: "stretch" }]}>
              {[date, finish].map((value, i) => (
                <React.Fragment key={i}>
                  {i === 1 && (
                    <View style={{ width: 1, backgroundColor: line }} />
                  )}
                  <View style={{ flex: 1, alignItems: "center", gap: 6 }}>
                    <View style={[s.row, { gap: 5 }]}>
                      <Icon
                        name={i ? "log-out-outline" : "log-in-outline"}
                        color={i ? purple : green}
                        size={16}
                      />
                      <T size={13} color={muted}>
                        {i ? "Clock-out time" : "Clock-in time"}
                      </T>
                    </View>
                    <T bold size={17} style={{ fontVariant: ["tabular-nums"] }}>
                      {value ? time(value) : "Ongoing"}
                    </T>
                    {value && day(value) !== day(date) && (
                      <T size={12} color={muted}>
                        {day(value)}
                      </T>
                    )}
                  </View>
                </React.Fragment>
              ))}
            </View>
          </View>
        );
      })}
    </View>
  );
}
