import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FlatList, Linking, Pressable, Text, TextInput, View, useWindowDimensions } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "@/lib/api";
import { useKeyboardHeight } from "@/lib/keyboard";
import { canSell, useAuth } from "@/lib/auth";
import { loadCatalog } from "@/lib/data";
import { chatDay, clock, hasPrice, priceText, telUrl, title, type Vehicle } from "@/lib/format";
import { CONVO_STATUS } from "@/lib/labels";
import { Empty, ListRow, Photo, SearchBar, Sheet, useNotify } from "@/components/ui";
import { ActionChip, channelLabel, ChatAvatar } from "@/components/chat";
import { font, wa } from "@/theme";

type Mode = "send" | "quote" | "reserve";

export default function Thread() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user, crm } = useAuth();
  const router = useRouter();
  const notify = useNotify();
  const kb = useKeyboardHeight();
  const insets = useSafeAreaInsets();
  const [data, setData] = useState<any>(null);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [picker, setPicker] = useState<Mode | null>(null);
  const list = useRef<FlatList>(null);
  const atBottom = useRef(true);

  const load = useCallback(async () => {
    try {
      setData(await api(`/api/admin/crm/conversations/${id}`));
    } catch (e: any) {
      notify(e.message, true);
    }
  }, [id, notify]);
  useFocusEffect(
    useCallback(() => {
      load();
      const t = setInterval(load, 8000);
      return () => clearInterval(t);
    }, [load]),
  );
  useEffect(() => {
    if (data && atBottom.current) setTimeout(() => list.current?.scrollToEnd({ animated: false }), 50);
  }, [data]);
  const items = useMemo(() => withDays(data?.messages ?? []), [data]);
  const { width } = useWindowDimensions();

  if (!data) return (
    <View style={{ flex: 1, backgroundColor: wa.wall }}>
      <Stack.Screen options={{ title: "Chat", headerStyle: { backgroundColor: wa.header }, headerTintColor: "#fff" }} />
    </View>
  );
  const c = data.conversation;
  const mine = c.agentId && c.agentId === crm?.me?.agentId;
  const linked = Boolean(crm?.me?.agentId);
  const closed = c.windowExpiresAt && new Date(c.windowExpiresAt) < new Date();
  const customer = { customerName: c.contactName || "", customerPhone: c.contactPhone || "", omniConversationId: String(c.id) };

  const send = async () => {
    const content = text.trim();
    if (!content) return;
    setSending(true);
    try {
      await api(`/api/admin/crm/conversations/${id}/messages`, { method: "POST", body: { content } });
      setText("");
      atBottom.current = true;
      await load();
    } catch (e: any) {
      notify(e.message, true);
    } finally {
      setSending(false);
    }
  };
  const act = (path: string, ok: string, after?: () => void) => async () => {
    try {
      await api(`/api/admin/crm/conversations/${id}/${path}`, { method: "POST" });
      notify(ok);
      after ? after() : await load();
    } catch (e: any) {
      notify(e.message, true);
    }
  };

  const actions = [
    ...(linked && !mine ? [{ k: "claim", t: "Tomar", tone: "primary" as const }] : []),
    ...(telUrl(c.contactPhone) ? [{ k: "call", t: "Llamar" }] : []),
    { k: "send", t: "Enviar vehículo" },
    ...(canSell(user) ? [{ k: "quote", t: "Cotizar" }, { k: "reserve", t: "Reservar" }] : []),
    { k: "appt", t: "Agendar" },
    ...(c.status !== "resolved" ? [{ k: "resolve", t: "Resolver", tone: "done" as const }] : []),
  ];
  const subtitle = `${channelLabel(c.channel)} · ${CONVO_STATUS[c.status] || c.status} · ${mine ? "tuyo" : c.agentName || "sin asignar"}`;

  return (
    <View style={{ flex: 1, backgroundColor: wa.wall, paddingBottom: kb }}>
      <Stack.Screen
        options={{
          title: c.contactName || c.contactPhone || "Chat",
          headerStyle: { backgroundColor: wa.header },
          headerTintColor: "#fff",
          headerTitleAlign: "left",
          // The contact on the green bar, as in WhatsApp: photo, name, and what we know of the chat.
          headerTitle: () => (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10, width: width - 110 }}>
              <ChatAvatar name={c.contactName || c.contactPhone} size={38} onDark />
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={{ fontFamily: font.bold, fontSize: 16.5, color: "#fff" }} numberOfLines={1}>{c.contactName || c.contactPhone || "Chat"}</Text>
                <Text style={{ fontFamily: font.regular, fontSize: 12, color: "rgba(255,255,255,0.8)" }} numberOfLines={1}>{subtitle}</Text>
              </View>
            </View>
          ),
        }}
      />
      <FlatList
        horizontal
        data={actions}
        keyExtractor={(i) => i.k}
        showsHorizontalScrollIndicator={false}
        style={{ flexGrow: 0, backgroundColor: "#fff", borderBottomWidth: 1, borderBottomColor: wa.line }}
        contentContainerStyle={{ padding: 8, gap: 8 }}
        renderItem={({ item }) => (
          <ActionChip
            title={item.t}
            tone={"tone" in item ? item.tone : "plain"}
            onPress={() => {
              if (item.k === "claim") return act("claim", "Conversación tomada: ahora está en Mis chats.")();
              if (item.k === "call") return void Linking.openURL(telUrl(c.contactPhone));
              if (item.k === "send" || item.k === "quote" || item.k === "reserve") return setPicker(item.k as Mode);
              if (item.k === "appt") return router.push({ pathname: "/appointment", params: { kind: "testdrive", ...customer } });
              if (item.k === "resolve") return act("resolve", "Conversación resuelta.", () => router.back())();
            }}
          />
        )}
      />
      <FlatList
        ref={list}
        data={items}
        keyExtractor={(i) => i.key}
        contentContainerStyle={{ paddingHorizontal: 10, paddingVertical: 10, gap: 2, flexGrow: 1 }}
        style={{ backgroundColor: wa.wall }}
        onScroll={(e) => {
          const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
          atBottom.current = contentSize.height - contentOffset.y - layoutMeasurement.height < 80;
        }}
        scrollEventThrottle={100}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={<Text style={{ textAlign: "center", marginTop: 20, fontFamily: font.regular, fontSize: 13, color: wa.meta }}>Sin mensajes todavía.</Text>}
        renderItem={({ item }) => (item.kind === "day" ? <DayChip label={item.label} /> : <Bubble m={item.m} first={item.first} />)}
      />
      {closed ? (
        <View style={{ marginHorizontal: 10, marginBottom: 4, padding: 10, borderRadius: 8, backgroundColor: wa.system }}>
          <Text style={{ fontFamily: font.regular, fontSize: 12.5, lineHeight: 17, color: wa.systemInk }}>Pasaron más de 24 h desde el último mensaje del cliente: Meta solo permite plantillas aprobadas. Envíala desde Omnicanal o espera a que el cliente escriba.</Text>
        </View>
      ) : null}
      <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 6, paddingHorizontal: 8, paddingTop: 6, paddingBottom: 8 + (kb ? 0 : insets.bottom), backgroundColor: wa.wall }}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Escribe un mensaje…"
          placeholderTextColor={wa.meta}
          selectionColor={wa.send}
          multiline
          maxLength={4000}
          style={{ flex: 1, minHeight: 46, maxHeight: 140, borderRadius: 23, paddingHorizontal: 18, paddingTop: 12, paddingBottom: 12, backgroundColor: "#fff", color: wa.text, fontFamily: font.regular, fontSize: 16, elevation: 1 }}
        />
        <Pressable onPress={send} disabled={sending || !text.trim()} style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: wa.send, alignItems: "center", justifyContent: "center", opacity: sending || !text.trim() ? 0.55 : 1, elevation: 1 }}>
          <Ionicons name="send" size={20} color="#fff" />
        </Pressable>
      </View>
      <VehiclePicker
        mode={picker}
        onClose={() => setPicker(null)}
        onPick={async (v) => {
          const mode = picker!;
          setPicker(null);
          if (mode === "send") {
            try {
              await api(`/api/admin/crm/conversations/${id}/vehicle`, { method: "POST", body: { vehicleId: v.id } });
              notify("Vehículo enviado al chat.");
              await load();
            } catch (e: any) {
              notify(e.message, true);
            }
          } else setTimeout(() => router.push({ pathname: mode === "quote" ? "/quote/new" : "/reserve", params: { vehicleId: v.id, ...customer } }), 150);
        }}
      />
    </View>
  );
}

type Item = { kind: "day"; key: string; label: string } | { kind: "msg"; key: string; m: any; first: boolean };

// The messages with a day separator before each new day, and the mark of the first bubble of a
// run (it gets the corner pointing at who sent it, and the sender's name).
function withDays(messages: any[]): Item[] {
  const out: Item[] = [];
  let day = "";
  let run = "";
  for (const m of messages) {
    const d = chatDay(m.createdAt);
    if (d.key !== day) {
      day = d.key;
      run = "";
      out.push({ kind: "day", key: `day-${d.key}`, label: d.label });
    }
    const who = m.internal ? "internal" : m.sender;
    out.push({ kind: "msg", key: String(m.id), m, first: who !== run });
    run = who;
  }
  return out;
}

const DayChip = ({ label }: { label: string }) => (
  <View style={{ alignSelf: "center", marginVertical: 8, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 8, backgroundColor: "rgba(255,255,255,0.92)", elevation: 1 }}>
    <Text style={{ fontFamily: font.semi, fontSize: 12, color: wa.systemInk }}>{label}</Text>
  </View>
);

function Bubble({ m, first }: { m: any; first: boolean }) {
  if (m.internal)
    return (
      <View style={{ alignSelf: "center", maxWidth: "90%", marginVertical: 4, backgroundColor: wa.system, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5 }}>
        <Text style={{ textAlign: "center", fontFamily: font.regular, fontSize: 12.5, color: wa.systemInk }}>{m.content}</Text>
      </View>
    );
  const own = m.sender !== "contact";
  const who = m.sender === "bot" ? { name: "IA", color: "#7e22ce" } : m.sender === "agent" ? { name: "Equipo", color: "#008069" } : null;
  const hasText = !m.deleted && Boolean(m.content);
  return (
    <View
      style={{
        alignSelf: own ? "flex-end" : "flex-start",
        maxWidth: "84%",
        marginTop: first ? 6 : 0,
        backgroundColor: own ? wa.out : wa.in,
        borderRadius: 8,
        // The first bubble of a run points its top corner at the side it comes from.
        borderTopRightRadius: own && first ? 0 : 8,
        borderTopLeftRadius: !own && first ? 0 : 8,
        padding: 4,
        elevation: 1,
      }}
    >
      {first && who ? <Text style={{ fontFamily: font.black, fontSize: 12, color: who.color, paddingHorizontal: 5, paddingTop: 1 }}>{who.name}</Text> : null}
      {m.media && !m.deleted ? (
        m.type === "image" ? (
          <Photo path={m.media} style={{ width: 230, height: 170, borderRadius: 6, backgroundColor: "#e9edef" }} />
        ) : (
          <Text style={{ fontFamily: font.regular, fontSize: 13, color: wa.meta, paddingHorizontal: 5, paddingTop: 2 }}>
            📎 {m.type === "audio" ? "Audio" : m.type === "video" ? "Video" : m.mediaName || "Archivo"} · ábrelo desde el panel
          </Text>
        )
      ) : null}
      <View style={{ paddingHorizontal: 5, paddingTop: 1 }}>
        {m.deleted ? (
          <Text style={{ fontFamily: font.regular, fontSize: 15, fontStyle: "italic", color: wa.meta }}>🚫 Mensaje eliminado{"\u00A0".repeat(own ? 36 : 28)}</Text>
        ) : hasText ? (
          // The invisible spaces at the end leave room for the time, which sits in the corner.
          <Text style={{ fontFamily: font.regular, fontSize: 15.5, lineHeight: 21, color: wa.text }}>
            {m.content}
            <Text style={{ fontSize: 12, color: "transparent" }}>{"\u00A0".repeat(own ? 34 : 26)}</Text>
          </Text>
        ) : (
          <View style={{ height: 16 }} />
        )}
        {m.failed ? <Text style={{ fontFamily: font.regular, fontSize: 12, color: wa.bad, marginTop: 2 }}>No le llegó al cliente{m.failedReason ? ": " + m.failedReason : ""}</Text> : null}
        <View style={{ position: "absolute", right: 5, bottom: -1, flexDirection: "row", alignItems: "center", gap: 3 }}>
          <Text style={{ fontFamily: font.regular, fontSize: 11, color: wa.meta }}>{clock(m.createdAt)}</Text>
          {own ? m.failed ? <Ionicons name="alert-circle" size={15} color={wa.bad} /> : <Ionicons name="checkmark" size={15} color={wa.meta} /> : null}
        </View>
      </View>
    </View>
  );
}

function VehiclePicker({ mode, onClose, onPick }: { mode: Mode | null; onClose: () => void; onPick: (v: Vehicle) => void }) {
  const [all, setAll] = useState<Vehicle[]>([]);
  const [q, setQ] = useState("");
  useEffect(() => {
    if (mode) loadCatalog().then(setAll);
  }, [mode]);
  const shown = all
    .filter((v) => mode === "send" || (!v.demo && (mode === "quote" ? hasPrice(v) : v.status === "available")))
    .filter((v) => `${v.stock} ${title(v)}`.toLowerCase().includes(q.toLowerCase()))
    .slice(0, 60);
  return (
    <Sheet visible={!!mode} onClose={onClose} title={mode === "reserve" ? "¿Qué vehículo reserva?" : mode === "quote" ? "¿Qué vehículo cotizas?" : "¿Qué vehículo envías?"}>
      <SearchBar value={q} onChangeText={setQ} placeholder="Buscar" />
      <View style={{ height: 10 }} />
      {shown.length ? (
        shown.map((v) => (
          <ListRow key={v.id} onPress={() => onPick(v)} left={<Photo path={typeof v.photos[0] === "string" ? v.photos[0] : v.photos[0]?.url} style={{ width: 54, height: 40, borderRadius: 8 }} />} title={title(v)} subtitle={`Stock ${v.stock} · ${priceText(v)}${v.reservation ? " · reservado" : ""}`} />
        ))
      ) : (
        <Empty title="Sin vehículos" />
      )}
    </Sheet>
  );
}
