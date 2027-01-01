import { useUI } from "./Appearance";
import { normalizeAmount } from "./arabic";
import React, { useState } from "react";
import {
  View,
  TextInput,
  TouchableOpacity,
  Platform,
  Alert,
} from "react-native";
const Picker: typeof import("@react-native-community/datetimepicker").default =
  Platform.OS === "web"
    ? (null as any)
    : require("@react-native-community/datetimepicker").default;
import Icon from "@expo/vector-icons/Ionicons";
import {
  day,
  time,
  money,
  daysBetween,
  midnight,
  duration,
  repayment,
  Kind,
  RequestItem,
} from "./model";
import { T, Button, Choices, icons } from "./ui";
const localDate = (d: Date) =>
  new Date(+d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const timePart = (d: Date) =>
  new Date(+d - d.getTimezoneOffset() * 60000).toISOString().slice(10, 16);
function Field({
  label,
  date,
  set,
  clock = false,
}: {
  label: string;
  date: Date;
  set: (d: Date) => void;
  clock?: boolean;
}) {
  const { s, purple, dark, ink, surface, line, rtl } = useUI();
  const [open, show] = useState(false);
  if (Platform.OS === "web") {
    const local = new Date(
      +date - date.getTimezoneOffset() * 60000,
    ).toISOString();
    return (
      <View style={{ gap: 8 }}>
        <T bold>{label}</T>
        {React.createElement("input", {
          type: clock ? "time" : "date",
          value: clock ? local.slice(11, 16) : local.slice(0, 10),
          style: {
            padding: 14,
            fontSize: 16,
            border: "1px solid " + line,
            color: ink,
            backgroundColor: surface,
            colorScheme: dark ? "dark" : "light",
            direction: rtl ? "rtl" : "ltr",
            borderRadius: 13,
          },
          onChange: (e: any) => {
            if (e.target.value)
              set(
                new Date(
                  clock
                    ? local.slice(0, 10) + "T" + e.target.value
                    : e.target.value + "T00:00",
                ),
              );
          },
        })}
      </View>
    );
  }
  return (
    <View style={{ gap: 8 }}>
      <T bold>{label}</T>
      <TouchableOpacity style={[s.input, s.row]} onPress={() => show(!open)}>
        <Icon
          name={clock ? "time-outline" : "calendar-outline"}
          color={purple}
          size={20}
        />
        <T>{clock ? time(date) : day(date)}</T>
      </TouchableOpacity>
      {open && (
        <Picker
          value={date}
          mode={clock ? "time" : "date"}
          minimumDate={clock ? undefined : midnight(new Date())}
          display={Platform.OS === "ios" ? "spinner" : "default"}
          themeVariant={dark ? "dark" : "light"}
          locale={rtl ? "ar-EG" : "en-US"}
          onChange={(e, d) => {
            if (Platform.OS === "android") show(false);
            if (d && e.type === "set") set(d);
          }}
        />
      )}
    </View>
  );
}
export default function Form({
  kind,
  balance,
  submit,
  review,
  setReview,
}: {
  kind: Kind;
  balance: number;
  submit: (r: RequestItem) => void;
  review: boolean;
  setReview: (v: boolean) => void;
}) {
  const { s, bg, colors, purple, muted, lav, tr } = useUI();
  const loan = kind === "Loan",
    leave = kind === "Leave";
  const [start, a] = useState(new Date()),
    [end, b] = useState(new Date()),
    [from, f] = useState(new Date(new Date().setHours(15, 0, 0, 0))),
    [to, t] = useState(new Date(new Date().setHours(17, 0, 0, 0)));
  const [type, choose] = useState(leave ? "Annual leave" : "Early departure"),
    [reason, note] = useState(""),
    [amount, change] = useState(""),
    [term, months] = useState("6"),
    [agreed, agree] = useState(false);
  const days = daysBetween(start, end),
    ms =
      ((to.getHours() - from.getHours()) * 60 +
        to.getMinutes() -
        from.getMinutes()) *
      60000;
  const details = loan
    ? repayment(+amount, +term, new Date())
    : leave
      ? day(start) + " – " + day(end) + " · " + days + " days"
      : day(start) + "\n" + time(from) + " – " + time(to);
  function send() {
    const error =
      loan && (!/^\d{1,7}$/.test(amount) || +amount < 1)
        ? "Enter a positive amount in whole SAR (up to 7 digits)."
        : !loan && midnight(start) < midnight(new Date())
          ? "Choose today or a future date."
          : leave && days < 1
            ? "End date must be on or after the start date."
            : leave && type === "Annual leave" && days > balance
              ? "Insufficient annual leave balance."
              : kind === "Permission" && ms <= 0
                ? "End time must be later than start time."
                : !leave && !reason.trim()
                  ? "Please enter a reason."
                  : "";
    if (error && Platform.OS === "web") return window.alert(tr(error));
    if (error) return Alert.alert(tr("Check request"), tr(error));
    if (loan && !review) {
      agree(false);
      return setReview(true);
    }
    submit({
      id: Date.now(),
      amount: +amount,
      term: +term,
      consent: agreed,
      start: localDate(start) + (leave ? "T00:00" : timePart(from)),
      end: localDate(leave ? end : start) + (leave ? "T00:00" : timePart(to)),
      kind,
      title: loan ? "Loan · " + money(+amount) : type,
      details,
      reason: reason.trim(),
      status: "Pending",
      days: leave ? days : undefined,
    });
  }
  return (
    <>
      <View
        style={[
          s.row,
          { backgroundColor: bg[kind], padding: 16, borderRadius: 14 },
        ]}
      >
        <View style={{ flex: 1 }}>
          <T bold size={22}>
            {leave
              ? balance + " days"
              : loan
                ? review
                  ? money(+amount)
                  : "Salary loan"
                : "Short absence"}
          </T>
          {leave && <T>Annual leave available</T>}
        </View>
        <Icon name={icons[kind]} size={32} color={colors[kind]} />
      </View>
      {review ? (
        <>
          <View style={s.card}>
            <T bold>Repayment summary</T>
            <T style={{ lineHeight: 28 }}>{details}</T>
            <T bold>Reason</T>
            <T raw>{reason}</T>
          </View>
          <TouchableOpacity
            accessibilityRole="checkbox"
            accessibilityState={{ checked: agreed }}
            onPress={() => agree(!agreed)}
            style={s.row}
          >
            <Icon
              name={agreed ? "checkbox" : "square-outline"}
              color={purple}
              size={25}
            />
            <T style={{ flex: 1 }}>I agree to salary deductions.</T>
          </TouchableOpacity>
        </>
      ) : (
        <>
          {loan ? (
            <>
              <T bold>Amount (SAR)</T>
              <TextInput
                style={s.input}
                placeholder={tr("Enter amount")}
                placeholderTextColor={muted}
                keyboardType="number-pad"
                value={amount}
                onChangeText={(v) => change(normalizeAmount(v))}
                maxLength={7}
              />
              <T bold>Repayment period in months</T>
              <Choices
                items={["3", "6", "9", "12"]}
                value={term}
                select={months}
              />
              {+amount > 0 && (
                <T
                  style={{
                    lineHeight: 26,
                    backgroundColor: lav,
                    padding: 14,
                    borderRadius: 14,
                  }}
                >
                  {details}
                </T>
              )}
            </>
          ) : (
            <>
              <Choices
                items={
                  leave
                    ? ["Annual leave", "Sick leave"]
                    : ["Early departure", "Late arrival"]
                }
                value={type}
                select={(v) => {
                  choose(v);
                  if (!leave) {
                    f(
                      new Date(from.setHours(v === "Late arrival" ? 9 : 15, 0)),
                    );
                    t(new Date(to.setHours(v === "Late arrival" ? 10 : 17, 0)));
                  }
                }}
              />
              <Field
                label={leave ? "Start date" : "Date"}
                date={start}
                set={(d) => {
                  a(d);
                  if (d > end) b(d);
                }}
              />
              {leave ? (
                <Field label="End date" date={end} set={b} />
              ) : (
                <>
                  <Field label="From" clock date={from} set={f} />
                  <Field label="To" clock date={to} set={t} />
                </>
              )}
              <T bold color={purple}>
                {leave
                  ? days > 0
                    ? days + " calendar days"
                    : "Check dates"
                  : ms > 0
                    ? duration(ms) + " hours"
                    : "Check times"}
              </T>
            </>
          )}
          <T bold>{leave ? "Note (optional)" : "Reason"}</T>
          <TextInput
            multiline
            textAlignVertical="top"
            style={[s.input, { minHeight: 92 }]}
            placeholder={tr("Add a note")}
            placeholderTextColor={muted}
            value={reason}
            onChangeText={note}
          />
        </>
      )}
      <Button
        label={loan && !review ? "Review request" : "Submit request"}
        onPress={send}
        disabled={review && !agreed}
      />
      {review && (
        <Button
          label="Edit details"
          light
          onPress={() => {
            agree(false);
            setReview(false);
          }}
        />
      )}
    </>
  );
}
