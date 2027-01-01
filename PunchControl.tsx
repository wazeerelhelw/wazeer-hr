import React, { useState, useRef, useEffect } from "react";
import { View, Platform, TouchableOpacity, AppState } from "react-native";
import * as Location from "expo-location";
import { locationError, Fix } from "./geofence";
import type { Data } from "./model";
import { T, Button } from "./ui";
import { useUI } from "./Appearance";

export function PunchControl({
  site,
  out,
  submit,
}: {
  site: Data["site"];
  out: boolean;
  submit: (fix?: Fix) => void;
}) {
  const { s } = useUI();
  const [fix, setFix] = useState<Fix>();
  const [message, setMessage] = useState("");
  const [checking, setBusy] = useState(false);
  const seq = useRef(0);
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "background") {
        seq.current++;
        setFix(undefined);
        setBusy(false);
      }
    });
    return () => {
      seq.current++;
      sub.remove();
    };
  }, []);
  const blocked =
    site &&
    ("invalid" in site
      ? "Location configuration unavailable"
      : Platform.OS === "web"
        ? "Use the mobile app to verify location"
        : "");
  const error =
    blocked ||
    message ||
    (site && !("invalid" in site) ? locationError(site, fix, Date.now()) : "");
  async function verify(punch: boolean) {
    if (!site) {
      if (punch) submit();
      return;
    }
    if ("invalid" in site || blocked || checking) return;
    const id = ++seq.current;
    setBusy(true);
    setMessage("");
    setFix(undefined);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (id !== seq.current) return;
      if (!permission.granted) {
        setMessage("Location permission required");
        return;
      }
      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      if (id !== seq.current) return;
      const { latitude, longitude, accuracy } = position.coords;
      const point = {
        latitude,
        longitude,
        accuracy,
        timestamp: position.timestamp,
        mocked: position.mocked,
        platform: Platform.OS,
      };
      const reason = locationError(site, point, Date.now());
      if (reason) setMessage(reason);
      else if (punch) submit(point);
      else setFix(point);
    } catch {
      if (id === seq.current) setMessage("Location unavailable");
    } finally {
      if (id === seq.current) setBusy(false);
    }
  }
  return (
    <View style={{ gap: 10 }}>
      {site && "sites" in site && site.sites.length > 1 && (
        <T raw color="white" size={13}>
          {site.sites.map((x) => x.name).join(" · ")}
        </T>
      )}
      {!!site && (
        <View style={[s.row, { flexWrap: "wrap" }]}>
          <T color="white" size={14} style={{ flex: 1 }}>
            {checking ? "Checking location" : error || "Location verified"}
          </T>
          {!blocked && !checking && !!error && (
            <TouchableOpacity
              accessibilityRole="button"
              style={{ minHeight: 44, justifyContent: "center" }}
              onPress={() => verify(false)}
            >
              <T
                bold
                size={14}
                color="white"
                style={{ textDecorationLine: "underline" }}
              >
                Check location
              </T>
            </TouchableOpacity>
          )}
        </View>
      )}
      <Button
        light
        disabled={!!error || checking}
        label={out ? "Check out" : "Check in"}
        icon={out ? "log-out-outline" : "log-in-outline"}
        onPress={() => verify(true)}
      />
    </View>
  );
}
