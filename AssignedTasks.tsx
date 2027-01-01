import React, { useState } from "react";
import { View, TouchableOpacity, TextInput } from "react-native";
import Icon from "@expo/vector-icons/Ionicons";
import { Task, taskStates, day, midnight, time } from "./model";
import type { Actions } from "./Session";
import { useUI } from "./Appearance";
import { T, Choices, Button } from "./ui";

export default function AssignedTasks({
  tasks,
  send,
  now,
}: {
  tasks: Task[];
  send: Actions["send"];
  now: Date;
}) {
  const { s, muted, purple, green, line, bg, colors, dark, rtl, tr } = useUI();
  const [drafts, setDrafts] = useState<Record<number, string>>({});
  const [filter, setFilter] = useState("All");
  const [expanded, expand] = useState<number>();
  const done = tasks.filter((t) => t.status === "Completed").length;
  const visible = tasks.filter((t) => filter === "All" || t.status === filter);
  return (
    <>
      <View style={s.card}>
        <View style={[s.row, { justifyContent: "space-between" }]}>
          <T bold>Completed</T>
          <T bold color={purple}>
            {done} / {tasks.length}
          </T>
        </View>
        <View
          style={[
            s.row,
            { backgroundColor: line, borderRadius: 4, overflow: "hidden" },
          ]}
        >
          <View
            style={{
              height: 6,
              backgroundColor: green,
              width: tasks.length ? `${(100 * done) / tasks.length}%` : "0%",
            }}
          />
        </View>
      </View>
      <Choices
        items={["All", ...taskStates]}
        value={filter}
        select={(v) => {
          setFilter(v);
          expand(undefined);
        }}
      />
      {!visible.length && <T color={muted}>No tasks to show</T>}
      {visible.map((t) => {
        const open = t.id === expanded;
        const kind =
          t.status === "Completed"
            ? "Permission"
            : t.status === "In progress"
              ? "Leave"
              : "Loan";
        const date = new Date(t.due);
        const overdue = t.status !== "Completed" && date < midnight(now);
        return (
          <View key={t.id} style={s.card}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityState={{ expanded: open }}
              onPress={() => expand(open ? undefined : t.id)}
              style={{ gap: 10 }}
            >
              <View style={s.row}>
                <T bold style={{ flex: 1 }}>
                  {t.title}
                </T>
                <T
                  size={12}
                  bold
                  color={colors[kind]}
                  style={{
                    backgroundColor: bg[kind],
                    paddingHorizontal: 9,
                    paddingVertical: 4,
                    borderRadius: 8,
                  }}
                >
                  {t.status}
                </T>
              </View>
              <View style={[s.row, { flexWrap: "wrap" }]}>
                <Icon name="calendar-outline" color={muted} size={16} />
                <T
                  size={13}
                  color={overdue ? (dark ? "#ffabb4" : "#aa2335") : muted}
                >
                  {overdue ? "Overdue" : "Due"}
                </T>
                <T size={13} color={muted}>
                  {day(date) === day(now) ? "Today" : day(date)}
                </T>
                <View style={{ flex: 1 }} />
                <Icon
                  name={open ? "chevron-up" : "chevron-down"}
                  size={17}
                  color={muted}
                />
              </View>
            </TouchableOpacity>
            {open && (
              <>
                <T size={15}>{t.description}</T>
                <View style={[s.row, s.divider]}>
                  <T size={14} color={muted}>
                    Assigned by
                  </T>
                  <T size={14} bold>
                    {t.assignedBy}
                  </T>
                </View>
                <T size={14} bold>
                  Update status
                </T>
                <Choices
                  items={taskStates}
                  value={t.status}
                  select={(status) => {
                    if (status !== t.status)
                      send("task", { id: t.id, status }, () =>
                        setFilter("All"),
                      );
                  }}
                />
                <View
                  style={{
                    borderTopColor: line,
                    borderTopWidth: 1,
                    paddingTop: 16,
                    gap: 12,
                  }}
                >
                  <T bold>Task activity</T>
                  <TextInput
                    multiline
                    maxLength={2000}
                    textAlignVertical="top"
                    style={[s.input, { minHeight: 88 }]}
                    placeholderTextColor={muted}
                    accessibilityLabel={tr("Write a progress note")}
                    placeholder={tr("Write a progress note")}
                    value={drafts[t.id] ?? ""}
                    onChangeText={(text) =>
                      setDrafts((prev) => ({ ...prev, [t.id]: text }))
                    }
                  />
                  <Button
                    label="Save note"
                    icon="add-outline"
                    disabled={!drafts[t.id]?.trim()}
                    onPress={() => {
                      const text = drafts[t.id];
                      send("task-note", { id: t.id, text }, () =>
                        setDrafts((prev) =>
                          prev[t.id] === text ? { ...prev, [t.id]: "" } : prev,
                        ),
                      );
                    }}
                  />
                  {!t.history?.length && (
                    <T size={14} color={muted}>
                      No activity yet
                    </T>
                  )}
                  {t.history?.map((event, index) => {
                    const stamp = new Date(event.at);
                    const note = event.type === "note";
                    return (
                      <View
                        key={event.at + "-" + index}
                        style={[s.row, s.divider, { alignItems: "flex-start" }]}
                      >
                        <Icon
                          name={
                            note
                              ? "chatbubble-outline"
                              : "swap-horizontal-outline"
                          }
                          color={purple}
                          size={18}
                        />
                        <View style={{ flex: 1, gap: 5 }}>
                          <T size={13} color={muted}>
                            {day(stamp)} · {time(stamp)}
                          </T>
                          <T raw size={15}>
                            {note
                              ? event.text
                              : rtl
                                ? `تغيّرت الحالة من «${tr(event.from)}» إلى «${tr(event.to)}»`
                                : `Status changed from ${event.from} to ${event.to}`}
                          </T>
                        </View>
                      </View>
                    );
                  })}
                </View>
              </>
            )}
          </View>
        );
      })}
    </>
  );
}
