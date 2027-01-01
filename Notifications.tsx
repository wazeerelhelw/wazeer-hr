import React, { useState, useEffect } from "react";
import {
  Modal,
  View,
  TouchableOpacity,
  ScrollView,
  TextInput,
} from "react-native";
import { SafeAreaView, SafeAreaProvider } from "react-native-safe-area-context";
import Storage from "@react-native-async-storage/async-storage";
import Icon from "@expo/vector-icons/Ionicons";
import { useUI } from "./Appearance";
import { RequestItem, Announcement, day, time } from "./model";
import type { Actions } from "./Session";
import { T, Button } from "./ui";

const key = "wazeer-employee-notifications-seen";
export function AnnouncementComposer({
  send,
  busy,
}: {
  send: Actions["send"];
  busy: boolean;
}) {
  const { s, muted, tr, green } = useUI();
  const [open, setOpen] = useState(false),
    [title, setTitle] = useState(""),
    [body, setBody] = useState(""),
    [published, confirm] = useState(false);
  if (!open)
    return (
      <>
        {published && <T color={green}>Published</T>}
        <Button
          icon="megaphone-outline"
          label="Publish announcement"
          onPress={() => {
            confirm(false);
            setOpen(true);
          }}
        />
      </>
    );
  return (
    <View style={s.card}>
      <T bold>Company announcements</T>
      <TextInput
        editable={!busy}
        accessibilityLabel={tr("Announcement title")}
        placeholder={tr("Announcement title")}
        placeholderTextColor={muted}
        style={s.input}
        value={title}
        onChangeText={setTitle}
        maxLength={100}
      />
      <TextInput
        editable={!busy}
        accessibilityLabel={tr("Announcement text")}
        placeholder={tr("Announcement text")}
        placeholderTextColor={muted}
        style={[s.input, { minHeight: 140 }]}
        multiline
        textAlignVertical="top"
        value={body}
        onChangeText={setBody}
        maxLength={3000}
      />
      <Button
        label="Publish announcement"
        disabled={busy || !title.trim() || !body.trim()}
        onPress={() =>
          send("announce", { title, body }, () => {
            setTitle("");
            setBody("");
            setOpen(false);
            confirm(true);
          })
        }
      />
      <Button
        label="Cancel"
        light
        disabled={busy}
        onPress={() => setOpen(false)}
      />
    </View>
  );
}
export default function Notifications({
  requests,
  announcements,
  send,
  onSelect,
}: {
  requests: RequestItem[];
  announcements: Announcement[];
  send: Actions["send"];
  onSelect: (id: number) => void;
}) {
  const { s, tr, rtl, ink, surface, canvas, purple, line, muted, lav } =
    useUI();
  const [open, setOpen] = useState(false),
    [selected, select] = useState<Announcement>(),
    [seen, setSeen] = useState(0);
  useEffect(() => {
    Storage.getItem(key)
      .then((v) => setSeen((old) => Math.max(old, Number(v) || 0)))
      .catch(() => {});
  }, []);
  const updates = requests
    .filter((r) => r.status !== "Cancelled" && (r.hrAt || r.managerAt))
    .map((r) => ({ r, stamp: r.hrAt ?? r.managerAt! }))
    .sort((a, b) => b.stamp - a.stamp);
  const latest = updates[0]?.stamp ?? 0;
  const unread = latest > seen || announcements.some((a) => !a.read);
  useEffect(() => {
    if (open && !selected && latest > seen) {
      setSeen(latest);
      Storage.setItem(key, String(latest)).catch(() => {});
    }
  }, [open, selected, latest, seen]);
  const close = () => (selected ? select(undefined) : setOpen(false));
  const title = (a: Announcement) =>
    rtl && a.demo ? "مرحبًا بك في بوابة الموظفين" : a.title;
  const stamp = (at: number) => day(new Date(at)) + " · " + time(new Date(at));
  return (
    <>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={tr(
          unread ? "Unread notifications" : "Notifications",
        )}
        style={[
          s.tile,
          { borderWidth: 1, borderColor: line, backgroundColor: surface },
        ]}
        onPress={() => setOpen(true)}
      >
        <Icon name="notifications-outline" size={25} color={purple} />
        {unread && (
          <View
            style={{
              position: "absolute",
              top: 7,
              right: 9,
              width: 12,
              height: 12,
              borderRadius: 6,
              backgroundColor: "#e40928",
              borderColor: surface,
              borderWidth: 1.5,
            }}
          />
        )}
      </TouchableOpacity>
      <Modal visible={open} animationType="slide" onRequestClose={close}>
        <SafeAreaProvider>
          <SafeAreaView style={{ flex: 1, backgroundColor: canvas }}>
            <View
              style={{
                flex: 1,
                width: "100%",
                maxWidth: 540,
                alignSelf: "center",
              }}
            >
              <View
                style={[
                  s.row,
                  {
                    padding: 12,
                    borderBottomWidth: 1,
                    borderColor: line,
                    backgroundColor: surface,
                  },
                ]}
              >
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={tr("Back")}
                  style={s.tile}
                  onPress={close}
                >
                  <Icon
                    name={rtl ? "arrow-forward" : "arrow-back"}
                    color={ink}
                    size={24}
                  />
                </TouchableOpacity>
                <T size={22} bold>
                  {selected ? "Announcement" : "Notifications"}
                </T>
              </View>
              <ScrollView
                key={selected?.id ?? "list"}
                contentContainerStyle={s.page}
              >
                {selected ? (
                  <View style={[s.card, { padding: 20, gap: 18 }]}>
                    <T size={23} bold raw>
                      {title(selected)}
                    </T>
                    <View style={[s.row, s.divider]}>
                      <Icon name="megaphone-outline" size={20} color={purple} />
                      <View>
                        <T bold color={purple}>
                          HR
                        </T>
                        <T size={13} color={muted}>
                          {stamp(selected.id)}
                        </T>
                      </View>
                    </View>
                    <T raw size={17} style={{ lineHeight: 31 }}>
                      {rtl && selected.demo
                        ? "اضغط على الجرس في الصفحة الرئيسية لمتابعة إعلانات الشركة وقرارات طلباتك.\n\nافتح أي إعلان لقراءة تفاصيله. تقدر ترجع له في أي وقت."
                        : selected.body}
                    </T>
                  </View>
                ) : (
                  <>
                    <T bold size={18}>
                      Company announcements
                    </T>
                    {announcements.map((a) => (
                      <TouchableOpacity
                        key={a.id}
                        accessibilityRole="button"
                        style={s.card}
                        onPress={() => {
                          select(a);
                          if (!a.read) send("read-announcement", { id: a.id });
                        }}
                      >
                        <View style={s.row}>
                          <Icon
                            name="megaphone-outline"
                            size={19}
                            color={purple}
                          />
                          <T size={14} color={purple}>
                            HR
                          </T>
                          <View style={{ flex: 1 }} />
                          {!a.read && (
                            <T
                              size={13}
                              bold
                              color={purple}
                              style={{
                                backgroundColor: lav,
                                paddingHorizontal: 10,
                                borderRadius: 8,
                              }}
                            >
                              New
                            </T>
                          )}
                        </View>
                        <T bold raw size={18}>
                          {title(a)}
                        </T>
                        <View
                          style={[s.row, { justifyContent: "space-between" }]}
                        >
                          <T size={13} color={muted}>
                            {stamp(a.id)}
                          </T>
                          <Icon
                            name={rtl ? "chevron-back" : "chevron-forward"}
                            size={18}
                            color={muted}
                          />
                        </View>
                      </TouchableOpacity>
                    ))}
                    <T bold size={18}>
                      Request updates
                    </T>
                    {!updates.length && <T color={muted}>No updates yet</T>}
                    {updates.map(({ r, stamp: at }) => (
                      <TouchableOpacity
                        key={r.id}
                        accessibilityRole="button"
                        style={s.card}
                        onPress={() => {
                          close();
                          onSelect(r.id);
                        }}
                      >
                        <T bold>{r.title}</T>
                        <T color={purple}>
                          {r.status === "Pending"
                            ? "Awaiting HR review"
                            : r.status}
                        </T>
                        <T size={13} color={muted}>
                          {stamp(at)}
                        </T>
                      </TouchableOpacity>
                    ))}
                  </>
                )}
              </ScrollView>
            </View>
          </SafeAreaView>
        </SafeAreaProvider>
      </Modal>
    </>
  );
}
