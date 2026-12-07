// The Omnicanal inbox: WhatsApp, Instagram and Facebook as the person's own agent.
import { useCallback, useEffect, useRef, useState } from "react";
import { FlatList, Pressable, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { api } from "@/lib/api";
import { isAdmin, useAuth } from "@/lib/auth";
import { ago } from "@/lib/format";
import { CONVO_STATUS } from "@/lib/labels";
import { setUnread } from "@/lib/unread";
import { ActionChip, channelLabel, channelLook, ChatAvatar, ChatEmpty, ChatLoading, ChatNotice, ChatSearch, ChatTabs, Tag } from "@/components/chat";
import { font, omni } from "@/theme";

// Omnicanal's colours for a chat's state and for who has it.
const STATE: Record<string, [string, string]> = { open: ["#dbeafe", "#1d4ed8"], pending: ["#fef3c7", "#b45309"], bot: ["#f3e8ff", "#7e22ce"], resolved: ["#dcfce7", "#15803d"] };

export function ConvoRow({ c, mineId, onPress }: { c: any; mineId?: number | null; onPress: () => void }) {
  const mine = Boolean(c.agentId && c.agentId === mineId);
  const [stateBg, stateInk] = STATE[c.status] || [omni.muted, omni.subtle];
  const owner: [string, string, string] = mine ? [omni.primaryTint, omni.primaryInk, "Tuyo"] : c.agentName ? [omni.muted, omni.subtle, c.agentName] : ["#ffedd5", "#c2410c", "Sin asignar"];
  const look = channelLook(c.channel);
  return (
    <Pressable onPress={onPress} android_ripple={{ color: "rgba(15,179,174,0.12)" }} style={({ pressed }) => ({ backgroundColor: pressed ? omni.muted : omni.card, borderBottomWidth: 1, borderBottomColor: omni.border })}>
      <View style={{ flexDirection: "row", gap: 12, paddingHorizontal: 16, paddingVertical: 12 }}>
        <ChatAvatar name={c.contactName || c.contactPhone} channel={c.channel} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
            <Text style={{ flex: 1, fontFamily: font.black, fontSize: 15, color: omni.text }} numberOfLines={1}>
              {c.contactName || c.contactPhone || "Cliente"}
            </Text>
            <Text style={{ fontFamily: font.semi, fontSize: 11.5, color: c.unreadCount ? omni.primaryInk : omni.subtle }}>{ago(c.updatedAt)}</Text>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 2 }}>
            <Text style={{ flex: 1, fontFamily: c.unreadCount ? font.semi : font.regular, fontSize: 13.5, color: c.unreadCount ? omni.text : omni.subtle }} numberOfLines={1}>
              {c.lastMessage || "Sin mensajes"}
            </Text>
            {c.unreadCount ? (
              <View style={{ minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 6, backgroundColor: omni.primary, alignItems: "center", justifyContent: "center" }}>
                <Text style={{ fontFamily: font.black, fontSize: 11, color: "#fff" }}>{c.unreadCount > 99 ? "99+" : c.unreadCount}</Text>
              </View>
            ) : null}
          </View>
          <View style={{ flexDirection: "row", gap: 6, marginTop: 7, flexWrap: "wrap", alignItems: "center" }}>
            <Tag bg={stateBg} fg={stateInk}>{c.status === "bot" ? "IA" : CONVO_STATUS[c.status] || c.status}</Tag>
            {look ? <Tag bg={look.tint} fg={look.ink} icon={look.icon}>{channelLabel(c.channel)}</Tag> : <Tag bg={omni.muted} fg={omni.subtle}>{channelLabel(c.channel)}</Tag>}
            <Tag bg={owner[0]} fg={owner[1]}>{owner[2]}</Tag>
          </View>
        </View>
      </View>
    </Pressable>
  );
}

export default function Chats() {
  const { user, crm, refreshCrm } = useAuth();
  const router = useRouter();
  const linked = Boolean(crm?.me?.agentId);
  const [scope, setScope] = useState<"mine" | "general" | "resolved">(linked ? "mine" : "general");
  const [search, setSearch] = useState("");
  const [list, setList] = useState<any[] | null>(null);
  const [status, setStatus] = useState<"loading" | "ok" | "unconfigured" | "down" | "unlinked">("loading");
  const [error, setError] = useState("");
  const timer = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  // The list is light, so while it is on screen the status bar icons are dark.
  const [focused, setFocused] = useState(false);
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );

  const load = useCallback(async () => {
    const c = await refreshCrm(!crm?.connected);
    if (!c?.configured) return setStatus("unconfigured");
    if (!c.connected) return (setError(c.error || ""), setStatus("down"));
    const isLinked = Boolean(c.me?.agentId);
    if (!isLinked && !isAdmin(user)) return (setError(c.me?.error || ""), setStatus("unlinked"));
    const useScope = !isLinked && scope === "mine" ? "general" : scope;
    try {
      const q = search ? `&search=${encodeURIComponent(search)}` : "";
      const { conversations } = await api<{ conversations: any[] }>(`/api/admin/crm/conversations?scope=${useScope}${q}`);
      setList(conversations);
      setStatus("ok");
      if (useScope === "mine") setUnread(conversations.reduce((n, x) => n + x.unreadCount, 0));
    } catch (e: any) {
      setError(e.message);
      setStatus("down");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope, search, user]);

  useFocusEffect(
    useCallback(() => {
      load();
      timer.current = setInterval(load, 10_000);
      return () => clearInterval(timer.current);
    }, [load]),
  );
  useEffect(() => {
    const t = setTimeout(load, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const bar = focused ? <StatusBar style="dark" /> : null;
  if (status === "loading") return <><ChatLoading />{bar}</>;
  if (status === "unconfigured") return <><ChatEmpty title="Omnicanal aún no está conectado." body="Cuando administración conecte Omnicanal, aquí atenderás WhatsApp, Instagram y Facebook como agente." />{bar}</>;
  if (status === "down") return <><ChatEmpty title="No se pudo conectar con Omnicanal." body={error || "Inténtalo de nuevo en unos minutos."} action={<ActionChip title="Reintentar" onPress={load} />} />{bar}</>;
  if (status === "unlinked") return <><ChatEmpty title="Tu usuario no está vinculado a Omnicanal." body={error || "Pide a administración que te vincule a tu agente (Más → Equipo)."} />{bar}</>;
  const scopes: ["mine" | "general" | "resolved", string][] = [["mine", "Mis chats"], ["general", "Por atender"], ["resolved", "Resueltos"]];
  return (
    <View style={{ flex: 1, backgroundColor: omni.bg }}>
      {bar}
      <View style={{ gap: 10, padding: 12, backgroundColor: omni.card, borderBottomWidth: 1, borderBottomColor: omni.border }}>
        <ChatTabs value={scope} options={scopes.filter(([k]) => k !== "mine" || linked)} onChange={setScope} />
        <ChatSearch value={search} onChangeText={setSearch} placeholder="Buscar cliente o mensaje" />
      </View>
      <FlatList
        data={list ?? []}
        keyExtractor={(c) => String(c.id)}
        contentContainerStyle={{ paddingBottom: 24, flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={!linked ? <ChatNotice>Atiendes como administración. Vincula tu usuario a un agente (Más → Equipo) para tener chats propios y tomar conversaciones.</ChatNotice> : undefined}
        renderItem={({ item }) => <ConvoRow c={item} mineId={crm?.me?.agentId} onPress={() => router.push({ pathname: "/chat/[id]", params: { id: String(item.id) } })} />}
        ListEmptyComponent={<Text style={{ padding: 24, textAlign: "center", fontFamily: font.regular, fontSize: 14, color: omni.subtle }}>{scope === "mine" ? "No tienes chats abiertos. Toma uno en «Por atender»." : "No hay conversaciones aquí."}</Text>}
      />
    </View>
  );
}
