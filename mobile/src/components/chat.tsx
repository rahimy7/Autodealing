// Light building blocks for the two chat screens (see `omni` and `wa` in theme.ts). The rest of the
// app's components are made for the dark look, so the chats get their own.
import React, { useState } from "react";
import { ActivityIndicator, Pressable, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { initials } from "@/lib/format";
import { CHANNEL } from "@/lib/labels";
import { font, omni } from "@/theme";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

// Where a chat comes from, in each network's own colour (the same ones Omnicanal uses).
const LOOK: Record<string, { icon: IconName; color: string; tint: string; ink: string }> = {
  whatsapp: { icon: "logo-whatsapp", color: "#25d366", tint: "rgba(37,211,102,0.15)", ink: "#128c4a" },
  instagram: { icon: "logo-instagram", color: "#e1306c", tint: "rgba(225,48,108,0.12)", ink: "#c2255c" },
  facebook: { icon: "logo-facebook", color: "#1877f2", tint: "rgba(24,119,242,0.12)", ink: "#1565d8" },
};
export const channelLabel = (channel: string) => CHANNEL[channel]?.[0] ?? channel;
export const channelLook = (channel: string) => LOOK[channel];

export function ChatAvatar({ name, size = 46, channel, onDark }: { name?: string; size?: number; channel?: string; onDark?: boolean }) {
  const look = channel ? LOOK[channel] : undefined;
  const badge = Math.round(size * 0.42);
  return (
    <View style={{ width: size, height: size }}>
      <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: onDark ? "rgba(255,255,255,0.22)" : omni.muted, alignItems: "center", justifyContent: "center" }}>
        <Text style={{ fontFamily: font.black, fontSize: size / 3, color: onDark ? "#fff" : omni.text }}>{initials(name)}</Text>
      </View>
      {look ? (
        <View style={{ position: "absolute", right: -3, bottom: -3, width: badge, height: badge, borderRadius: badge / 2, backgroundColor: "#fff", borderWidth: 1, borderColor: omni.border, alignItems: "center", justifyContent: "center" }}>
          <Ionicons name={look.icon} size={Math.round(badge * 0.68)} color={look.color} />
        </View>
      ) : null}
    </View>
  );
}

export function Tag({ bg, fg, icon, children }: { bg: string; fg: string; icon?: IconName; children: React.ReactNode }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 3, backgroundColor: bg, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2.5 }}>
      {icon ? <Ionicons name={icon} size={11} color={fg} /> : null}
      <Text style={{ fontFamily: font.bold, fontSize: 10.5, color: fg }} numberOfLines={1}>
        {children}
      </Text>
    </View>
  );
}

export const ChatLoading = () => (
  <View style={{ flex: 1, backgroundColor: omni.bg, alignItems: "center", justifyContent: "center" }}>
    <ActivityIndicator color={omni.primary} />
  </View>
);

export const ChatEmpty = ({ title, body, action }: { title: string; body?: string; action?: React.ReactNode }) => (
  <View style={{ flex: 1, backgroundColor: omni.bg, alignItems: "center", justifyContent: "center", paddingHorizontal: 28, gap: 8 }}>
    <Ionicons name="chatbubbles-outline" size={40} color={omni.subtle} />
    <Text style={{ fontFamily: font.black, fontSize: 16, color: omni.text, textAlign: "center" }}>{title}</Text>
    {body ? <Text style={{ fontFamily: font.regular, fontSize: 14, lineHeight: 20, color: omni.subtle, textAlign: "center", maxWidth: 340 }}>{body}</Text> : null}
    {action ? <View style={{ marginTop: 10 }}>{action}</View> : null}
  </View>
);

export const ChatNotice = ({ children }: { children: React.ReactNode }) => (
  <View style={{ margin: 12, backgroundColor: "#dbeafe", borderRadius: 10, padding: 12 }}>
    <Text style={{ fontFamily: font.regular, fontSize: 13, lineHeight: 19, color: "#1d4ed8" }}>{children}</Text>
  </View>
);

// Omnicanal's tabs: the active one is solid teal, the rest are plain text.
export function ChatTabs<K extends string>({ options, value, onChange }: { options: [K, string][]; value: K; onChange: (k: K) => void }) {
  return (
    <View style={{ flexDirection: "row", gap: 6 }}>
      {options.map(([k, label]) => (
        <Pressable key={k} onPress={() => onChange(k)} style={{ flex: 1, alignItems: "center", paddingVertical: 8, borderRadius: 8, backgroundColor: value === k ? omni.primary : "transparent" }}>
          <Text style={{ fontFamily: font.bold, fontSize: 13, color: value === k ? "#fff" : omni.subtle }} numberOfLines={1}>
            {label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

export function ChatSearch({ value, onChangeText, placeholder }: { value: string; onChangeText: (t: string) => void; placeholder: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8, height: 44, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: omni.border, backgroundColor: omni.bg }}>
      <Ionicons name="search" size={18} color={omni.subtle} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="rgba(112,117,143,0.75)"
        selectionColor={omni.primary}
        autoCorrect={false}
        returnKeyType="search"
        style={{ flex: 1, height: 44, padding: 0, fontFamily: font.regular, fontSize: 15, color: omni.text }}
      />
      {value ? (
        <Pressable onPress={() => onChangeText("")} hitSlop={10}>
          <Ionicons name="close-circle" size={18} color={omni.subtle} />
        </Pressable>
      ) : null}
    </View>
  );
}

// A pill of the actions bar in a conversation. It ignores taps while an action is still running,
// like the app's own buttons do.
export function ActionChip({ title, onPress, tone = "plain" }: { title: string; onPress: () => void | Promise<void>; tone?: "plain" | "primary" | "done" }) {
  const [pending, setPending] = useState(false);
  const look = tone === "primary" ? { bg: "#00a884", fg: "#fff", bd: "#00a884" } : tone === "done" ? { bg: "#fff", fg: "#008069", bd: "#00a884" } : { bg: "#fff", fg: "#111b21", bd: "#d1d7db" };
  const run = async () => {
    if (pending) return;
    try {
      const r = onPress();
      if (r && typeof (r as Promise<void>).then === "function") {
        setPending(true);
        await r;
      }
    } finally {
      setPending(false);
    }
  };
  return (
    <Pressable onPress={run} disabled={pending} android_ripple={{ color: "rgba(0,168,132,0.15)", borderless: false }} style={{ flexDirection: "row", alignItems: "center", gap: 6, minHeight: 34, paddingHorizontal: 14, borderRadius: 17, borderWidth: 1, borderColor: look.bd, backgroundColor: look.bg, opacity: pending ? 0.6 : 1 }}>
      {pending ? <ActivityIndicator size="small" color={look.fg} /> : null}
      <Text style={{ fontFamily: font.bold, fontSize: 13, color: look.fg }} numberOfLines={1}>
        {title}
      </Text>
    </Pressable>
  );
}
