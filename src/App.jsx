import React, { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { loadShared, saveShared, loadPersonal, savePersonal } from "./storage";
import {
  LayoutDashboard,
  PlusCircle,
  ClipboardList,
  Package,
  Bell,
  Coffee,
  Truck,
  CheckCircle2,
  Clock,
  Sprout,
  Flame,
  Boxes,
  X,
  Plus,
  ChevronRight,
  User,
  Phone,
  MapPin,
  StickyNote,
  RefreshCw,
  AlertCircle,
  Ban,
} from "lucide-react";

/* ---------------------------------------------------------------------- */
/*  Tokens                                                                 */
/* ---------------------------------------------------------------------- */

const C = {
  bg: "#15100b",
  surface: "#211a13",
  surfaceAlt: "#2a2118",
  surfaceRaised: "#332821",
  border: "#3c2e22",
  borderSoft: "#2f2419",
  text: "#f2e8d8",
  textMuted: "#b9a891",
  textFaint: "#8a7a64",
  green: "#8aa06b",
  greenDim: "#5c6e46",
  amber: "#c97a3a",
  amberDim: "#8a5228",
  gold: "#e0ae4c",
  goldDim: "#9c7830",
  slate: "#7c8ca6",
  slateDim: "#4f5c70",
  blue: "#6c93a6",
  red: "#c15c4a",
  redDim: "#7d3b2e",
};

const FONT_IMPORT =
  "@import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600;9..144,700&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;700&display=swap');";

const DEPARTMENTS = ["Order Desk", "Roasting", "Packing", "Delivery", "Admin"];

const STATUS = {
  new: { label: "New Ticket", color: C.slate, dim: C.slateDim, next: "processing" },
  processing: { label: "Processing", color: C.amber, dim: C.amberDim, next: "ready" },
  ready: { label: "Ready", color: C.gold, dim: C.goldDim, next: "out_for_delivery" },
  out_for_delivery: { label: "Out for Delivery", color: C.blue, dim: C.slateDim, next: "delivered" },
  delivered: { label: "Delivered", color: C.green, dim: C.greenDim, next: null },
  cancelled: { label: "Cancelled", color: C.red, dim: C.redDim, next: null },
};
const STATUS_ORDER = ["new", "processing", "ready", "out_for_delivery", "delivered"];

function uid() {
  try {
    return crypto.randomUUID();
  } catch {
    return "id-" + Date.now() + "-" + Math.random().toString(16).slice(2);
  }
}

function fmtKg(n) {
  const v = Number(n) || 0;
  return (Math.round(v * 100) / 100).toString();
}

function todayStamp() {
  const d = new Date();
  return (
    String(d.getFullYear()).slice(2) +
    String(d.getMonth() + 1).padStart(2, "0") +
    String(d.getDate()).padStart(2, "0")
  );
}

function timeAgo(iso) {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return m + "m ago";
  const h = Math.floor(m / 60);
  if (h < 24) return h + "h ago";
  const dd = Math.floor(h / 24);
  return dd + "d ago";
}

/* ---------------------------------------------------------------------- */
/*  Small UI primitives                                                    */
/* ---------------------------------------------------------------------- */

function Badge({ children, color, dim }) {
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        padding: "3px 10px",
        borderRadius: 999,
        fontSize: 11,
        fontWeight: 600,
        letterSpacing: 0.4,
        textTransform: "uppercase",
        color: color,
        background: dim + "33",
        border: `1px solid ${dim}66`,
        fontFamily: "'Inter', sans-serif",
        whiteSpace: "nowrap",
      }}
    >
      <span style={{ width: 6, height: 6, borderRadius: 999, background: color }} />
      {children}
    </span>
  );
}

function Button({ children, onClick, variant = "primary", disabled, style, type = "button", title }) {
  const base = {
    fontFamily: "'Inter', sans-serif",
    fontWeight: 600,
    fontSize: 13.5,
    padding: "9px 16px",
    borderRadius: 8,
    border: "1px solid transparent",
    cursor: disabled ? "not-allowed" : "pointer",
    opacity: disabled ? 0.5 : 1,
    display: "inline-flex",
    alignItems: "center",
    gap: 7,
    transition: "filter 0.15s ease, transform 0.1s ease",
  };
  const variants = {
    primary: { background: C.amber, color: "#1a1208", border: `1px solid ${C.amber}` },
    ghost: { background: "transparent", color: C.text, border: `1px solid ${C.border}` },
    subtle: { background: C.surfaceAlt, color: C.textMuted, border: `1px solid ${C.border}` },
    danger: { background: "transparent", color: C.red, border: `1px solid ${C.redDim}` },
    gold: { background: C.gold, color: "#1a1208", border: `1px solid ${C.gold}` },
  };
  return (
    <button
      type={type}
      title={title}
      disabled={disabled}
      onClick={onClick}
      onMouseEnter={(e) => !disabled && (e.currentTarget.style.filter = "brightness(1.12)")}
      onMouseLeave={(e) => (e.currentTarget.style.filter = "none")}
      style={{ ...base, ...variants[variant], ...style }}
    >
      {children}
    </button>
  );
}

function Field({ label, children }) {
  return (
    <label style={{ display: "flex", flexDirection: "column", gap: 6, fontFamily: "'Inter', sans-serif" }}>
      <span style={{ fontSize: 12, fontWeight: 600, color: C.textMuted, letterSpacing: 0.3 }}>{label}</span>
      {children}
    </label>
  );
}

const inputStyle = {
  background: C.surfaceAlt,
  border: `1px solid ${C.border}`,
  borderRadius: 7,
  padding: "9px 11px",
  color: C.text,
  fontSize: 14,
  fontFamily: "'Inter', sans-serif",
  outline: "none",
};

function Input(props) {
  return <input {...props} style={{ ...inputStyle, ...(props.style || {}) }} />;
}
function Select(props) {
  return (
    <select {...props} style={{ ...inputStyle, ...(props.style || {}) }}>
      {props.children}
    </select>
  );
}
function TextArea(props) {
  return <textarea {...props} style={{ ...inputStyle, resize: "vertical", minHeight: 60, ...(props.style || {}) }} />;
}

function Card({ children, style }) {
  return (
    <div
      style={{
        background: C.surface,
        border: `1px solid ${C.borderSoft}`,
        borderRadius: 12,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

function Empty({ icon: Icon, title, sub }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "48px 20px",
        color: C.textFaint,
        textAlign: "center",
        gap: 8,
      }}
    >
      <Icon size={28} strokeWidth={1.4} color={C.textFaint} />
      <div style={{ fontFamily: "'Fraunces', serif", fontSize: 17, color: C.textMuted }}>{title}</div>
      {sub && <div style={{ fontSize: 13, maxWidth: 320, fontFamily: "'Inter', sans-serif" }}>{sub}</div>}
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/*  Identity gate                                                          */
/* ---------------------------------------------------------------------- */

function IdentityGate({ onSet }) {
  const [name, setName] = useState("");
  const [dept, setDept] = useState(DEPARTMENTS[0]);
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: C.bg,
        fontFamily: "'Inter', sans-serif",
        padding: 20,
      }}
    >
      <style>{FONT_IMPORT}</style>
      <Card style={{ width: 380, padding: 28 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: 8,
              background: `linear-gradient(155deg, ${C.amber}, ${C.goldDim})`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Coffee size={18} color="#1a1208" />
          </div>
          <div style={{ fontFamily: "'Fraunces', serif", fontSize: 19, color: C.text, fontWeight: 600 }}>
            Jugal Coffee Estate
          </div>
        </div>
        <div style={{ color: C.textMuted, fontSize: 13, marginBottom: 22 }}>
          Order &amp; Roast Floor — sign in to your station
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <Field label="Your name">
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Suman"
              autoFocus
            />
          </Field>
          <Field label="Your station / department">
            <Select value={dept} onChange={(e) => setDept(e.target.value)}>
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </Select>
          </Field>
          <Button
            variant="primary"
            disabled={!name.trim()}
            onClick={() => onSet({ name: name.trim(), dept })}
            style={{ justifyContent: "center", marginTop: 6, padding: "11px 16px" }}
          >
            Enter the floor <ChevronRight size={15} />
          </Button>
        </div>
        <div style={{ marginTop: 16, fontSize: 11.5, color: C.textFaint, lineHeight: 1.5 }}>
          Everyone on the same link shares one order &amp; inventory board — pick the station you're
          working today. You can switch anytime from the top bar.
        </div>
      </Card>
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/*  Main App                                                               */
/* ---------------------------------------------------------------------- */

export default function App() {
  const [identity, setIdentity] = useState(undefined); // undefined = loading, null = needs setup
  const [tab, setTab] = useState("dashboard");
  const [coffeeTypes, setCoffeeTypes] = useState([]);
  const [orders, setOrders] = useState([]);
  const [tx, setTx] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [lastRead, setLastRead] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);

  const showToast = useCallback((msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2800);
  }, []);

  // initial load
  useEffect(() => {
    (async () => {
      const id = await loadPersonal("jce-identity", null);
      setIdentity(id);
      const [ct, ord, txs, notifs, lr] = await Promise.all([
        loadShared("jce-coffee-types", []),
        loadShared("jce-orders", []),
        loadShared("jce-inventory-tx", []),
        loadShared("jce-notifications", []),
        loadPersonal("jce-last-read", 0),
      ]);
      setCoffeeTypes(ct);
      setOrders(ord);
      setTx(txs);
      setNotifications(notifs);
      setLastRead(lr);
      setLoaded(true);
    })();
  }, []);

  const refresh = useCallback(async () => {
    setSyncing(true);
    const [ord, txs, notifs, ct] = await Promise.all([
      loadShared("jce-orders", []),
      loadShared("jce-inventory-tx", []),
      loadShared("jce-notifications", []),
      loadShared("jce-coffee-types", []),
    ]);
    setOrders(ord);
    setTx(txs);
    setNotifications(notifs);
    setCoffeeTypes(ct);
    setSyncing(false);
  }, []);

  // poll for changes from other stations
  useEffect(() => {
    if (!loaded) return;
    const t = setInterval(refresh, 7000);
    const onFocus = () => refresh();
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(t);
      window.removeEventListener("focus", onFocus);
    };
  }, [loaded, refresh]);

  async function setAndSaveIdentity(id) {
    setIdentity(id);
    await savePersonal("jce-identity", id);
  }

  async function pushNotification(entry) {
    const next = [{ id: uid(), at: new Date().toISOString(), ...entry }, ...notifications].slice(0, 300);
    setNotifications(next);
    await saveShared("jce-notifications", next);
  }

  async function markAllRead() {
    const now = Date.now();
    setLastRead(now);
    await savePersonal("jce-last-read", now);
  }

  const unreadCount = useMemo(
    () => notifications.filter((n) => new Date(n.at).getTime() > lastRead).length,
    [notifications, lastRead]
  );

  /* ---- coffee types ---- */
  async function addCoffeeType(data) {
    const next = [...coffeeTypes, { id: uid(), createdAt: new Date().toISOString(), ...data }];
    setCoffeeTypes(next);
    await saveShared("jce-coffee-types", next);
    showToast(`Added coffee type "${data.name}"`);
  }

  /* ---- inventory transactions ---- */
  async function addTx(entry) {
    const next = [{ id: uid(), at: new Date().toISOString(), by: identity.name, ...entry }, ...tx];
    setTx(next);
    await saveShared("jce-inventory-tx", next);
  }

  /* ---- orders ---- */
  async function createOrder(order) {
    const dateOrders = orders.filter((o) => o.ticket.startsWith("JCE-" + todayStamp()));
    const ticket = `JCE-${todayStamp()}-${String(dateOrders.length + 1).padStart(3, "0")}`;
    const now = new Date().toISOString();
    const newOrder = {
      id: uid(),
      ticket,
      status: "new",
      createdAt: now,
      createdBy: identity.name,
      statusHistory: [{ status: "new", by: identity.name, at: now }],
      ...order,
    };
    const next = [newOrder, ...orders];
    setOrders(next);
    await saveShared("jce-orders", next);
    await pushNotification({
      type: "new_order",
      ticket,
      orderId: newOrder.id,
      message: `Ticket ${ticket} created for ${order.customerName} — assigned to ${order.assignedDept}`,
      department: order.assignedDept,
      by: identity.name,
    });
    showToast(`Ticket ${ticket} created`);
    return newOrder;
  }

  async function advanceStatus(order, cancel) {
    const newStatus = cancel ? "cancelled" : STATUS[order.status].next;
    if (!newStatus) return;
    const now = new Date().toISOString();
    const updated = {
      ...order,
      status: newStatus,
      statusHistory: [...order.statusHistory, { status: newStatus, by: identity.name, at: now }],
    };
    const next = orders.map((o) => (o.id === order.id ? updated : o));
    setOrders(next);
    await saveShared("jce-orders", next);
    await pushNotification({
      type: "status_change",
      ticket: order.ticket,
      orderId: order.id,
      message: `Ticket ${order.ticket} → ${STATUS[newStatus].label} (by ${identity.name})`,
      department: order.assignedDept,
      by: identity.name,
    });
    showToast(`${order.ticket} → ${STATUS[newStatus].label}`);
  }

  if (identity === undefined || !loaded) {
    return (
      <div
        style={{
          minHeight: "100vh",
          background: C.bg,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: C.textMuted,
          fontFamily: "'Inter', sans-serif",
        }}
      >
        <style>{FONT_IMPORT}</style>
        Loading the floor…
      </div>
    );
  }
  if (!identity) {
    return <IdentityGate onSet={setAndSaveIdentity} />;
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        background: C.bg,
        color: C.text,
        fontFamily: "'Inter', sans-serif",
        display: "flex",
      }}
    >
      <style>{`
        ${FONT_IMPORT}
        * { box-sizing: border-box; }
        ::selection { background: ${C.amber}55; }
        ::-webkit-scrollbar { width: 9px; height: 9px; }
        ::-webkit-scrollbar-thumb { background: ${C.border}; border-radius: 6px; }
        ::-webkit-scrollbar-track { background: transparent; }
        input:focus, select:focus, textarea:focus { border-color: ${C.amber} !important; }
        @media (max-width: 860px) {
          .jce-sidebar { display: none !important; }
          .jce-mobilenav { display: flex !important; }
        }
      `}</style>

      <Sidebar
        tab={tab}
        setTab={setTab}
        unreadCount={unreadCount}
        identity={identity}
      />

      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
        <TopBar
          identity={identity}
          onSwitch={() => setAndSaveIdentity(null)}
          syncing={syncing}
          onRefresh={refresh}
        />
        <MobileNav tab={tab} setTab={setTab} unreadCount={unreadCount} />

        <div style={{ flex: 1, overflowY: "auto", padding: "22px 26px 60px" }}>
          {tab === "dashboard" && (
            <Dashboard
              orders={orders}
              coffeeTypes={coffeeTypes}
              tx={tx}
              notifications={notifications}
              setTab={setTab}
            />
          )}
          {tab === "new" && (
            <NewTicket coffeeTypes={coffeeTypes} onCreate={createOrder} setTab={setTab} />
          )}
          {tab === "orders" && (
            <OrdersBoard
              orders={orders}
              coffeeTypes={coffeeTypes}
              identity={identity}
              onAdvance={advanceStatus}
            />
          )}
          {tab === "inventory" && (
            <Inventory
              coffeeTypes={coffeeTypes}
              tx={tx}
              orders={orders}
              onAddType={addCoffeeType}
              onAddTx={addTx}
              identity={identity}
            />
          )}
          {tab === "notifications" && (
            <Notifications
              notifications={notifications}
              lastRead={lastRead}
              onMarkRead={markAllRead}
            />
          )}
        </div>
      </div>

      {toast && (
        <div
          style={{
            position: "fixed",
            bottom: 22,
            left: "50%",
            transform: "translateX(-50%)",
            background: C.surfaceRaised,
            border: `1px solid ${C.border}`,
            color: C.text,
            padding: "10px 18px",
            borderRadius: 9,
            fontSize: 13.5,
            fontWeight: 500,
            boxShadow: "0 8px 24px rgba(0,0,0,0.4)",
            zIndex: 100,
          }}
        >
          {toast}
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/*  Sidebar / TopBar / MobileNav                                           */
/* ---------------------------------------------------------------------- */

const NAV = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "new", label: "New Ticket", icon: PlusCircle },
  { id: "orders", label: "Orders", icon: ClipboardList },
  { id: "inventory", label: "Inventory", icon: Boxes },
  { id: "notifications", label: "Notifications", icon: Bell },
];

function Sidebar({ tab, setTab, unreadCount, identity }) {
  return (
    <div
      className="jce-sidebar"
      style={{
        width: 216,
        borderRight: `1px solid ${C.borderSoft}`,
        background: C.surface,
        padding: "20px 14px",
        display: "flex",
        flexDirection: "column",
        gap: 4,
        flexShrink: 0,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 9, padding: "0 8px 20px" }}>
        <div
          style={{
            width: 30,
            height: 30,
            borderRadius: 7,
            background: `linear-gradient(155deg, ${C.amber}, ${C.goldDim})`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <Coffee size={16} color="#1a1208" />
        </div>
        <div>
          <div style={{ fontFamily: "'Fraunces', serif", fontSize: 15, fontWeight: 600, lineHeight: 1.1 }}>
            Jugal Coffee
          </div>
          <div style={{ fontSize: 10.5, color: C.textFaint, letterSpacing: 0.5 }}>ORDER &amp; ROAST FLOOR</div>
        </div>
      </div>
      {NAV.map((n) => {
        const active = tab === n.id;
        const Icon = n.icon;
        return (
          <button
            key={n.id}
            onClick={() => setTab(n.id)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "9px 12px",
              borderRadius: 8,
              border: "none",
              cursor: "pointer",
              background: active ? C.surfaceRaised : "transparent",
              color: active ? C.text : C.textMuted,
              fontFamily: "'Inter', sans-serif",
              fontSize: 13.5,
              fontWeight: active ? 600 : 500,
              textAlign: "left",
              position: "relative",
            }}
          >
            <Icon size={16} color={active ? C.gold : C.textFaint} />
            {n.label}
            {n.id === "notifications" && unreadCount > 0 && (
              <span
                style={{
                  marginLeft: "auto",
                  background: C.amber,
                  color: "#1a1208",
                  fontSize: 10.5,
                  fontWeight: 700,
                  borderRadius: 999,
                  padding: "1px 6px",
                }}
              >
                {unreadCount}
              </span>
            )}
          </button>
        );
      })}
      <div style={{ marginTop: "auto", padding: "12px 8px 0", fontSize: 11, color: C.textFaint, lineHeight: 1.5 }}>
        Signed in as
        <div style={{ color: C.textMuted, fontWeight: 600, fontSize: 12.5 }}>{identity.name}</div>
        <div>{identity.dept}</div>
      </div>
    </div>
  );
}

function MobileNav({ tab, setTab, unreadCount }) {
  return (
    <div
      className="jce-mobilenav"
      style={{
        display: "none",
        borderBottom: `1px solid ${C.borderSoft}`,
        background: C.surface,
        padding: "8px 10px",
        gap: 4,
        overflowX: "auto",
      }}
    >
      {NAV.map((n) => {
        const active = tab === n.id;
        const Icon = n.icon;
        return (
          <button
            key={n.id}
            onClick={() => setTab(n.id)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: "7px 11px",
              borderRadius: 20,
              border: "none",
              cursor: "pointer",
              background: active ? C.amber : "transparent",
              color: active ? "#1a1208" : C.textMuted,
              fontSize: 12.5,
              fontWeight: 600,
              flexShrink: 0,
              position: "relative",
            }}
          >
            <Icon size={13} />
            {n.label}
            {n.id === "notifications" && unreadCount > 0 && (
              <span
                style={{
                  background: active ? "#1a1208" : C.amber,
                  color: active ? C.gold : "#1a1208",
                  fontSize: 9.5,
                  fontWeight: 700,
                  borderRadius: 999,
                  padding: "0 5px",
                }}
              >
                {unreadCount}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

function TopBar({ identity, onSwitch, syncing, onRefresh }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "14px 24px",
        borderBottom: `1px solid ${C.borderSoft}`,
        background: C.bg,
      }}
    >
      <div style={{ fontSize: 12, color: C.textFaint }}>
        {new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <button
          onClick={onRefresh}
          title="Refresh"
          style={{
            background: "none",
            border: "none",
            cursor: "pointer",
            color: C.textFaint,
            display: "flex",
            alignItems: "center",
          }}
        >
          <RefreshCw size={14} style={{ animation: syncing ? "spin 0.8s linear infinite" : "none" }} />
          <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </button>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            background: C.surface,
            border: `1px solid ${C.borderSoft}`,
            borderRadius: 20,
            padding: "5px 6px 5px 12px",
          }}
        >
          <span style={{ fontSize: 12.5, color: C.textMuted }}>
            <strong style={{ color: C.text }}>{identity.name}</strong> · {identity.dept}
          </span>
          <Button variant="subtle" onClick={onSwitch} style={{ padding: "5px 10px", fontSize: 11.5, borderRadius: 16 }}>
            Switch
          </Button>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/*  Dashboard                                                              */
/* ---------------------------------------------------------------------- */

function StatCard({ label, value, color, icon: Icon }) {
  return (
    <Card style={{ padding: "16px 18px", flex: "1 1 130px", minWidth: 130 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ fontSize: 11.5, color: C.textFaint, fontWeight: 600, letterSpacing: 0.4, textTransform: "uppercase" }}>
          {label}
        </div>
        <Icon size={14} color={color} />
      </div>
      <div style={{ fontFamily: "'Fraunces', serif", fontSize: 30, fontWeight: 600, color: C.text, marginTop: 6 }}>
        {value}
      </div>
    </Card>
  );
}

function Dashboard({ orders, coffeeTypes, tx, notifications, setTab }) {
  const counts = useMemo(() => {
    const c = { new: 0, processing: 0, ready: 0, out_for_delivery: 0, delivered: 0 };
    orders.forEach((o) => {
      if (c[o.status] !== undefined) c[o.status]++;
    });
    return c;
  }, [orders]);

  const deliveredToday = useMemo(() => {
    const today = new Date().toDateString();
    return orders.filter(
      (o) => o.status === "delivered" && new Date(o.statusHistory.at(-1)?.at || o.createdAt).toDateString() === today
    ).length;
  }, [orders]);

  const inv = useMemo(() => computeInventory(coffeeTypes, tx, orders), [coffeeTypes, tx, orders]);
  const recent = orders.slice(0, 5);
  const recentNotifs = notifications.slice(0, 6);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      <div>
        <div style={{ fontFamily: "'Fraunces', serif", fontSize: 24, fontWeight: 600 }}>Today on the floor</div>
        <div style={{ color: C.textMuted, fontSize: 13.5, marginTop: 3 }}>
          {orders.length} tickets total · {deliveredToday} delivered today
        </div>
      </div>

      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <StatCard label="New" value={counts.new} color={STATUS.new.color} icon={Clock} />
        <StatCard label="Processing" value={counts.processing} color={STATUS.processing.color} icon={Flame} />
        <StatCard label="Ready" value={counts.ready} color={STATUS.ready.color} icon={Package} />
        <StatCard label="Out for Delivery" value={counts.out_for_delivery} color={STATUS.out_for_delivery.color} icon={Truck} />
        <StatCard label="Delivered" value={counts.delivered} color={STATUS.delivered.color} icon={CheckCircle2} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr", gap: 18, alignItems: "start" }}>
        <Card style={{ padding: 18 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
            <div style={{ fontFamily: "'Fraunces', serif", fontSize: 16, fontWeight: 600 }}>Recent tickets</div>
            <Button variant="subtle" onClick={() => setTab("orders")} style={{ fontSize: 12, padding: "6px 10px" }}>
              View all <ChevronRight size={13} />
            </Button>
          </div>
          {recent.length === 0 ? (
            <Empty icon={ClipboardList} title="No tickets yet" sub="Create your first order to see it here." />
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {recent.map((o) => (
                <div
                  key={o.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "9px 12px",
                    background: C.surfaceAlt,
                    borderRadius: 8,
                    border: `1px solid ${C.borderSoft}`,
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 12.5, color: C.gold }}>
                      {o.ticket}
                    </div>
                    <div style={{ fontSize: 13, color: C.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {o.customerName}
                    </div>
                  </div>
                  <Badge color={STATUS[o.status].color} dim={STATUS[o.status].dim}>
                    {STATUS[o.status].label}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card style={{ padding: 18 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
            <div style={{ fontFamily: "'Fraunces', serif", fontSize: 16, fontWeight: 600 }}>Notifications</div>
            <Button variant="subtle" onClick={() => setTab("notifications")} style={{ fontSize: 12, padding: "6px 10px" }}>
              View all <ChevronRight size={13} />
            </Button>
          </div>
          {recentNotifs.length === 0 ? (
            <Empty icon={Bell} title="Quiet so far" sub="Status changes will show up here." />
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {recentNotifs.map((n) => (
                <div key={n.id} style={{ fontSize: 12.5, color: C.textMuted, lineHeight: 1.4 }}>
                  <span style={{ color: C.text }}>{n.message}</span>
                  <div style={{ fontSize: 11, color: C.textFaint }}>{timeAgo(n.at)}</div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Card style={{ padding: 18 }}>
        <div style={{ fontFamily: "'Fraunces', serif", fontSize: 16, fontWeight: 600, marginBottom: 14 }}>
          Bean stock at a glance
        </div>
        {coffeeTypes.length === 0 ? (
          <Empty icon={Sprout} title="No coffee types yet" sub="Add your first coffee type from the Inventory tab." />
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {coffeeTypes.map((c) => (
              <MiniPipeline key={c.id} name={c.name} data={inv[c.id]} />
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

function MiniPipeline({ name, data }) {
  const d = data || { greenRemaining: 0, roastedRemaining: 0, packedRemaining: 0 };
  return (
    <div>
      <div style={{ fontSize: 13.5, fontWeight: 600, color: C.text, marginBottom: 5 }}>{name}</div>
      <div style={{ display: "flex", gap: 14, fontSize: 12, color: C.textMuted }}>
        <span>
          <span style={{ color: C.green }}>●</span> {fmtKg(d.greenRemaining)} kg green
        </span>
        <span>
          <span style={{ color: C.amber }}>●</span> {fmtKg(d.roastedRemaining)} kg roasted
        </span>
        <span>
          <span style={{ color: C.gold }}>●</span> {fmtKg(d.packedRemaining)} kg packed &amp; ready
        </span>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/*  New Ticket                                                             */
/* ---------------------------------------------------------------------- */

function NewTicket({ coffeeTypes, onCreate, setTab }) {
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [assignedDept, setAssignedDept] = useState("Packing");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState([{ coffeeTypeId: coffeeTypes[0]?.id || "", qtyKg: "", pricePerKg: "" }]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (coffeeTypes.length && !items[0].coffeeTypeId) {
      setItems((its) => its.map((it, i) => (i === 0 ? { ...it, coffeeTypeId: coffeeTypes[0].id } : it)));
    }
  }, [coffeeTypes]); // eslint-disable-line

  function updateItem(i, patch) {
    setItems((its) => its.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));
  }
  function addItem() {
    setItems((its) => [...its, { coffeeTypeId: coffeeTypes[0]?.id || "", qtyKg: "", pricePerKg: "" }]);
  }
  function removeItem(i) {
    setItems((its) => its.filter((_, idx) => idx !== i));
  }

  const validItems = items.filter((it) => it.coffeeTypeId && Number(it.qtyKg) > 0);
  const total = validItems.reduce((s, it) => s + Number(it.qtyKg) * (Number(it.pricePerKg) || 0), 0);
  const canSubmit = customerName.trim() && validItems.length > 0 && !submitting;

  async function submit() {
    if (!canSubmit) return;
    setSubmitting(true);
    await onCreate({
      customerName: customerName.trim(),
      phone: phone.trim(),
      address: address.trim(),
      assignedDept,
      notes: notes.trim(),
      items: validItems.map((it) => ({
        coffeeTypeId: it.coffeeTypeId,
        qtyKg: Number(it.qtyKg),
        pricePerKg: Number(it.pricePerKg) || 0,
      })),
    });
    setSubmitting(false);
    setCustomerName("");
    setPhone("");
    setAddress("");
    setNotes("");
    setItems([{ coffeeTypeId: coffeeTypes[0]?.id || "", qtyKg: "", pricePerKg: "" }]);
    setTab("orders");
  }

  if (coffeeTypes.length === 0) {
    return (
      <Card style={{ padding: 18, maxWidth: 560 }}>
        <Empty
          icon={Sprout}
          title="Add a coffee type first"
          sub="Before you can create an order ticket, add at least one coffee type from the Inventory tab so you can pick what's being sold."
        />
        <div style={{ display: "flex", justifyContent: "center", marginTop: 8 }}>
          <Button variant="primary" onClick={() => setTab("inventory")}>
            Go to Inventory
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <div style={{ maxWidth: 640, display: "flex", flexDirection: "column", gap: 20 }}>
      <div>
        <div style={{ fontFamily: "'Fraunces', serif", fontSize: 24, fontWeight: 600 }}>New order ticket</div>
        <div style={{ color: C.textMuted, fontSize: 13.5, marginTop: 3 }}>
          Fill this out and the assigned department gets notified instantly.
        </div>
      </div>

      <Card style={{ padding: 20, display: "flex", flexDirection: "column", gap: 16 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
          <Field label="Customer name *">
            <Input value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="e.g. Anish Shrestha" />
          </Field>
          <Field label="Phone">
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="98XXXXXXXX" />
          </Field>
        </div>
        <Field label="Delivery address / pickup note">
          <Input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Where should this go?" />
        </Field>

        <div>
          <div style={{ fontSize: 12, fontWeight: 600, color: C.textMuted, marginBottom: 8 }}>Order items</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {items.map((it, i) => (
              <div key={i} style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <Select
                  value={it.coffeeTypeId}
                  onChange={(e) => updateItem(i, { coffeeTypeId: e.target.value })}
                  style={{ flex: 2 }}
                >
                  {coffeeTypes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="kg"
                  value={it.qtyKg}
                  onChange={(e) => updateItem(i, { qtyKg: e.target.value })}
                  style={{ flex: 1 }}
                />
                <Input
                  type="number"
                  min="0"
                  step="1"
                  placeholder="Rs/kg (opt.)"
                  value={it.pricePerKg}
                  onChange={(e) => updateItem(i, { pricePerKg: e.target.value })}
                  style={{ flex: 1 }}
                />
                {items.length > 1 && (
                  <button
                    onClick={() => removeItem(i)}
                    style={{ background: "none", border: "none", color: C.textFaint, cursor: "pointer" }}
                    title="Remove item"
                  >
                    <X size={15} />
                  </button>
                )}
              </div>
            ))}
          </div>
          <Button variant="subtle" onClick={addItem} style={{ marginTop: 10, fontSize: 12.5 }}>
            <Plus size={13} /> Add another coffee
          </Button>
          {total > 0 && (
            <div style={{ marginTop: 10, fontSize: 13, color: C.textMuted }}>
              Estimated total: <strong style={{ color: C.gold }}>Rs {total.toFixed(0)}</strong>
            </div>
          )}
        </div>

        <Field label="Assign to department">
          <Select value={assignedDept} onChange={(e) => setAssignedDept(e.target.value)}>
            {DEPARTMENTS.filter((d) => d !== "Order Desk").map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Notes (optional)">
          <TextArea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Grind size, delivery window, special instructions…" />
        </Field>

        <Button variant="primary" disabled={!canSubmit} onClick={submit} style={{ justifyContent: "center", padding: "11px 16px" }}>
          {submitting ? "Creating…" : "Generate ticket"} <ChevronRight size={15} />
        </Button>
      </Card>
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/*  Orders board                                                           */
/* ---------------------------------------------------------------------- */

function canAct(order, identity) {
  if (identity.dept === "Admin") return true;
  if (order.status === "new" || order.status === "processing") return identity.dept === order.assignedDept;
  if (order.status === "ready" || order.status === "out_for_delivery") return identity.dept === "Delivery";
  return false;
}
function canCancel(order, identity) {
  if (order.status === "delivered" || order.status === "cancelled") return false;
  return identity.dept === "Admin" || identity.dept === "Order Desk";
}

function TicketCard({ order, coffeeTypesById, identity, onAdvance }) {
  const meta = STATUS[order.status];
  const [busy, setBusy] = useState(false);
  return (
    <Card
      style={{
        padding: "14px 16px",
        position: "relative",
        borderLeft: `3px solid ${meta.color}`,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 12.5, color: C.gold }}>{order.ticket}</div>
          <div style={{ fontFamily: "'Fraunces', serif", fontSize: 16, fontWeight: 600, marginTop: 2 }}>
            {order.customerName}
          </div>
        </div>
        <Badge color={meta.color} dim={meta.dim}>
          {meta.label}
        </Badge>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 3, marginTop: 10, fontSize: 12.5, color: C.textMuted }}>
        {order.phone && (
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <Phone size={11.5} /> {order.phone}
          </div>
        )}
        {order.address && (
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <MapPin size={11.5} /> {order.address}
          </div>
        )}
      </div>

      <div style={{ marginTop: 10, display: "flex", flexDirection: "column", gap: 3 }}>
        {order.items.map((it, i) => (
          <div key={i} style={{ fontSize: 12.5, color: C.text, display: "flex", justifyContent: "space-between" }}>
            <span>{coffeeTypesById[it.coffeeTypeId]?.name || "Unknown coffee"}</span>
            <span style={{ color: C.textMuted, fontFamily: "'JetBrains Mono', monospace" }}>{fmtKg(it.qtyKg)} kg</span>
          </div>
        ))}
      </div>

      {order.notes && (
        <div style={{ marginTop: 8, fontSize: 12, color: C.textFaint, display: "flex", gap: 5 }}>
          <StickyNote size={12} style={{ marginTop: 1, flexShrink: 0 }} /> {order.notes}
        </div>
      )}

      <div style={{ marginTop: 10, fontSize: 11, color: C.textFaint, display: "flex", justifyContent: "space-between" }}>
        <span>→ {order.assignedDept}</span>
        <span>{timeAgo(order.createdAt)}</span>
      </div>

      {order.status !== "delivered" && order.status !== "cancelled" && (
        <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
          {canAct(order, identity) && (
            <Button
              variant="gold"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                await onAdvance(order, false);
                setBusy(false);
              }}
              style={{ flex: 1, justifyContent: "center", fontSize: 12.5, padding: "7px 10px" }}
            >
              Mark {STATUS[meta.next]?.label}
            </Button>
          )}
          {canCancel(order, identity) && (
            <Button
              variant="danger"
              disabled={busy}
              title="Cancel ticket"
              onClick={async () => {
                setBusy(true);
                await onAdvance(order, true);
                setBusy(false);
              }}
              style={{ padding: "7px 9px" }}
            >
              <Ban size={13} />
            </Button>
          )}
        </div>
      )}
    </Card>
  );
}

function OrdersBoard({ orders, coffeeTypes, identity, onAdvance }) {
  const [filter, setFilter] = useState("active");
  const [q, setQ] = useState("");

  const coffeeTypesById = useMemo(
    () => Object.fromEntries(coffeeTypes.map((c) => [c.id, c])),
    [coffeeTypes]
  );

  const filtered = useMemo(() => {
    let list = orders;
    if (filter === "active") list = list.filter((o) => o.status !== "delivered" && o.status !== "cancelled");
    else if (filter !== "all") list = list.filter((o) => o.status === filter);
    if (q.trim()) {
      const s = q.toLowerCase();
      list = list.filter(
        (o) => o.ticket.toLowerCase().includes(s) || o.customerName.toLowerCase().includes(s) || (o.phone || "").includes(s)
      );
    }
    return list;
  }, [orders, filter, q]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
        <div>
          <div style={{ fontFamily: "'Fraunces', serif", fontSize: 24, fontWeight: 600 }}>Orders</div>
          <div style={{ color: C.textMuted, fontSize: 13.5, marginTop: 3 }}>{filtered.length} tickets shown</div>
        </div>
        <Input placeholder="Search ticket, name, phone…" value={q} onChange={(e) => setQ(e.target.value)} style={{ width: 240 }} />
      </div>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {[
          { id: "active", label: "Active" },
          { id: "all", label: "All" },
          ...STATUS_ORDER.map((s) => ({ id: s, label: STATUS[s].label })),
          { id: "cancelled", label: "Cancelled" },
        ].map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            style={{
              padding: "6px 13px",
              borderRadius: 20,
              border: `1px solid ${filter === f.id ? C.amber : C.border}`,
              background: filter === f.id ? C.amber + "22" : "transparent",
              color: filter === f.id ? C.gold : C.textMuted,
              fontSize: 12.5,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            {f.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <Card style={{ padding: 18 }}>
          <Empty icon={ClipboardList} title="No tickets here" sub="Try a different filter or create a new ticket." />
        </Card>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 14 }}>
          {filtered.map((o) => (
            <TicketCard
              key={o.id}
              order={o}
              coffeeTypesById={coffeeTypesById}
              identity={identity}
              onAdvance={onAdvance}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/*  Inventory                                                              */
/* ---------------------------------------------------------------------- */

function computeInventory(coffeeTypes, tx, orders) {
  const map = {};
  coffeeTypes.forEach((c) => {
    map[c.id] = {
      greenPurchased: 0,
      greenUsed: 0,
      greenRemaining: 0,
      roastedProduced: 0,
      roastedUsed: 0,
      roastedRemaining: 0,
      packedProduced: 0,
      packedSold: 0,
      packedRemaining: 0,
    };
  });
  tx.forEach((t) => {
    const m = map[t.coffeeTypeId];
    if (!m) return;
    if (t.type === "purchase") m.greenPurchased += Number(t.qtyKg) || 0;
    if (t.type === "roast") {
      m.greenUsed += Number(t.greenUsedKg) || 0;
      m.roastedProduced += Number(t.roastedOutputKg) || 0;
    }
    if (t.type === "pack") {
      m.roastedUsed += Number(t.roastedUsedKg) || 0;
      m.packedProduced += Number(t.packedOutputKg) || 0;
    }
  });
  orders.forEach((o) => {
    if (o.status !== "delivered") return;
    o.items.forEach((it) => {
      const m = map[it.coffeeTypeId];
      if (!m) return;
      m.packedSold += Number(it.qtyKg) || 0;
    });
  });
  Object.values(map).forEach((m) => {
    m.greenRemaining = m.greenPurchased - m.greenUsed;
    m.roastedRemaining = m.roastedProduced - m.roastedUsed;
    m.packedRemaining = m.packedProduced - m.packedSold;
  });
  return map;
}

function PipelineBar({ d }) {
  const max = Math.max(d.greenPurchased, d.roastedProduced, d.packedProduced, 0.001);
  const seg = (v) => Math.max((v / max) * 100, v > 0 ? 3 : 0);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      {[
        { label: "Green (raw) remaining", value: d.greenRemaining, total: d.greenPurchased, color: C.green },
        { label: "Roasted, unpacked", value: d.roastedRemaining, total: d.roastedProduced, color: C.amber },
        { label: "Packed & ready to sell", value: d.packedRemaining, total: d.packedProduced, color: C.gold },
      ].map((row) => (
        <div key={row.label}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11.5, color: C.textMuted, marginBottom: 3 }}>
            <span>{row.label}</span>
            <span style={{ fontFamily: "'JetBrains Mono', monospace", color: C.text }}>{fmtKg(row.value)} kg</span>
          </div>
          <div style={{ height: 6, background: C.surfaceAlt, borderRadius: 4, overflow: "hidden" }}>
            <div style={{ width: seg(row.value) + "%", height: "100%", background: row.color, borderRadius: 4 }} />
          </div>
        </div>
      ))}
    </div>
  );
}

function CoffeeTypeCard({ type, data, onAddTx, identity }) {
  const [openForm, setOpenForm] = useState(null); // 'purchase' | 'roast' | 'pack'
  return (
    <Card style={{ padding: 18 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <div style={{ fontFamily: "'Fraunces', serif", fontSize: 17, fontWeight: 600 }}>{type.name}</div>
          {type.origin && <div style={{ fontSize: 12, color: C.textFaint, marginTop: 2 }}>{type.origin}</div>}
        </div>
        <Coffee size={16} color={C.textFaint} />
      </div>
      {type.notes && <div style={{ fontSize: 12, color: C.textMuted, marginTop: 6 }}>{type.notes}</div>}

      <div style={{ marginTop: 14 }}>
        <PipelineBar d={data} />
      </div>

      <div style={{ display: "flex", gap: 7, marginTop: 14, flexWrap: "wrap" }}>
        <Button variant="subtle" onClick={() => setOpenForm(openForm === "purchase" ? null : "purchase")} style={{ fontSize: 12, padding: "6px 10px" }}>
          <Sprout size={12} color={C.green} /> Log purchase
        </Button>
        <Button variant="subtle" onClick={() => setOpenForm(openForm === "roast" ? null : "roast")} style={{ fontSize: 12, padding: "6px 10px" }}>
          <Flame size={12} color={C.amber} /> Log roast
        </Button>
        <Button variant="subtle" onClick={() => setOpenForm(openForm === "pack" ? null : "pack")} style={{ fontSize: 12, padding: "6px 10px" }}>
          <Package size={12} color={C.gold} /> Log packing
        </Button>
      </div>

      {openForm === "purchase" && (
        <PurchaseForm
          onSubmit={async (vals) => {
            await onAddTx({ coffeeTypeId: type.id, type: "purchase", ...vals });
            setOpenForm(null);
          }}
          onCancel={() => setOpenForm(null)}
        />
      )}
      {openForm === "roast" && (
        <RoastForm
          max={data.greenRemaining}
          onSubmit={async (vals) => {
            await onAddTx({ coffeeTypeId: type.id, type: "roast", ...vals });
            setOpenForm(null);
          }}
          onCancel={() => setOpenForm(null)}
        />
      )}
      {openForm === "pack" && (
        <PackForm
          max={data.roastedRemaining}
          onSubmit={async (vals) => {
            await onAddTx({ coffeeTypeId: type.id, type: "pack", ...vals });
            setOpenForm(null);
          }}
          onCancel={() => setOpenForm(null)}
        />
      )}
    </Card>
  );
}

function MiniForm({ children, onCancel, onSave, saveLabel = "Save", warning }) {
  return (
    <div style={{ marginTop: 12, padding: 12, background: C.surfaceAlt, borderRadius: 9, border: `1px solid ${C.border}` }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>{children}</div>
      {warning && (
        <div style={{ display: "flex", gap: 5, alignItems: "center", fontSize: 11.5, color: C.red, marginTop: 8 }}>
          <AlertCircle size={12} /> {warning}
        </div>
      )}
      <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
        <Button variant="primary" onClick={onSave} style={{ fontSize: 12.5, padding: "7px 12px" }}>
          {saveLabel}
        </Button>
        <Button variant="ghost" onClick={onCancel} style={{ fontSize: 12.5, padding: "7px 12px" }}>
          Cancel
        </Button>
      </div>
    </div>
  );
}

function PurchaseForm({ onSubmit, onCancel }) {
  const [qty, setQty] = useState("");
  const [price, setPrice] = useState("");
  const [supplier, setSupplier] = useState("");
  const valid = Number(qty) > 0;
  return (
    <MiniForm
      onCancel={onCancel}
      saveLabel="Add purchase"
      onSave={() => valid && onSubmit({ qtyKg: Number(qty), pricePerKg: Number(price) || 0, supplier })}
    >
      <div style={{ display: "flex", gap: 8 }}>
        <Input type="number" min="0" step="0.1" placeholder="Green beans bought (kg)" value={qty} onChange={(e) => setQty(e.target.value)} />
        <Input type="number" min="0" step="1" placeholder="Rs/kg (optional)" value={price} onChange={(e) => setPrice(e.target.value)} />
      </div>
      <Input placeholder="Supplier (optional)" value={supplier} onChange={(e) => setSupplier(e.target.value)} />
    </MiniForm>
  );
}

function RoastForm({ max, onSubmit, onCancel }) {
  const [greenUsed, setGreenUsed] = useState("");
  const [output, setOutput] = useState("");
  const over = Number(greenUsed) > max + 0.0001;
  const valid = Number(greenUsed) > 0 && Number(output) > 0 && !over;
  return (
    <MiniForm
      onCancel={onCancel}
      saveLabel="Add roast batch"
      warning={over ? `Only ${fmtKg(max)} kg green beans available.` : null}
      onSave={() => valid && onSubmit({ greenUsedKg: Number(greenUsed), roastedOutputKg: Number(output) })}
    >
      <div style={{ display: "flex", gap: 8 }}>
        <Input type="number" min="0" step="0.1" placeholder="Green used (kg)" value={greenUsed} onChange={(e) => setGreenUsed(e.target.value)} />
        <Input type="number" min="0" step="0.1" placeholder="Roasted output (kg)" value={output} onChange={(e) => setOutput(e.target.value)} />
      </div>
      <div style={{ fontSize: 11, color: C.textFaint }}>Available green stock: {fmtKg(max)} kg. Roasting usually loses ~12–18% weight.</div>
    </MiniForm>
  );
}

function PackForm({ max, onSubmit, onCancel }) {
  const [roastedUsed, setRoastedUsed] = useState("");
  const [output, setOutput] = useState("");
  const over = Number(roastedUsed) > max + 0.0001;
  const valid = Number(roastedUsed) > 0 && Number(output) > 0 && !over;
  return (
    <MiniForm
      onCancel={onCancel}
      saveLabel="Add packing batch"
      warning={over ? `Only ${fmtKg(max)} kg roasted beans available.` : null}
      onSave={() => valid && onSubmit({ roastedUsedKg: Number(roastedUsed), packedOutputKg: Number(output) })}
    >
      <div style={{ display: "flex", gap: 8 }}>
        <Input type="number" min="0" step="0.1" placeholder="Roasted used (kg)" value={roastedUsed} onChange={(e) => setRoastedUsed(e.target.value)} />
        <Input type="number" min="0" step="0.1" placeholder="Packed output (kg)" value={output} onChange={(e) => setOutput(e.target.value)} />
      </div>
      <div style={{ fontSize: 11, color: C.textFaint }}>Available roasted stock: {fmtKg(max)} kg.</div>
    </MiniForm>
  );
}

function AddTypeForm({ onSubmit, onClose }) {
  const [name, setName] = useState("");
  const [origin, setOrigin] = useState("");
  const [notes, setNotes] = useState("");
  return (
    <Card style={{ padding: 18, marginBottom: 4 }}>
      <div style={{ fontFamily: "'Fraunces', serif", fontSize: 16, fontWeight: 600, marginBottom: 12 }}>Add a coffee type</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <Field label="Name *">
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Ilam Arabica, Gulmi Washed" />
        </Field>
        <Field label="Origin (optional)">
          <Input value={origin} onChange={(e) => setOrigin(e.target.value)} placeholder="e.g. Ilam, Nepal" />
        </Field>
        <Field label="Notes (optional)">
          <TextArea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Tasting notes, process, altitude…" />
        </Field>
        <div style={{ display: "flex", gap: 8 }}>
          <Button
            variant="primary"
            disabled={!name.trim()}
            onClick={() => {
              onSubmit({ name: name.trim(), origin: origin.trim(), notes: notes.trim() });
              onClose();
            }}
          >
            Add coffee type
          </Button>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </div>
    </Card>
  );
}

function Inventory({ coffeeTypes, tx, orders, onAddType, onAddTx, identity }) {
  const [showAdd, setShowAdd] = useState(false);
  const inv = useMemo(() => computeInventory(coffeeTypes, tx, orders), [coffeeTypes, tx, orders]);
  const recentTx = tx.slice(0, 12);
  const typesById = useMemo(() => Object.fromEntries(coffeeTypes.map((c) => [c.id, c])), [coffeeTypes]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
        <div>
          <div style={{ fontFamily: "'Fraunces', serif", fontSize: 24, fontWeight: 600 }}>Inventory</div>
          <div style={{ color: C.textMuted, fontSize: 13.5, marginTop: 3 }}>
            Green beans purchased → roasted → packed → sold, per coffee.
          </div>
        </div>
        <Button variant="primary" onClick={() => setShowAdd((s) => !s)}>
          <Plus size={14} /> Coffee type
        </Button>
      </div>

      {showAdd && <AddTypeForm onSubmit={onAddType} onClose={() => setShowAdd(false)} />}

      {coffeeTypes.length === 0 ? (
        <Card style={{ padding: 18 }}>
          <Empty icon={Sprout} title="No coffee types yet" sub='Click "Coffee type" above to add your first one, e.g. Ilam Arabica.' />
        </Card>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 16 }}>
          {coffeeTypes.map((c) => (
            <CoffeeTypeCard key={c.id} type={c} data={inv[c.id]} onAddTx={onAddTx} identity={identity} />
          ))}
        </div>
      )}

      <Card style={{ padding: 18 }}>
        <div style={{ fontFamily: "'Fraunces', serif", fontSize: 16, fontWeight: 600, marginBottom: 12 }}>Recent stock activity</div>
        {recentTx.length === 0 ? (
          <Empty icon={Boxes} title="No activity yet" sub="Purchases, roasts, and packing runs will show up here." />
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {recentTx.map((t) => (
              <TxRow key={t.id} t={t} typeName={typesById[t.coffeeTypeId]?.name || "Unknown"} />
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

function TxRow({ t, typeName }) {
  const cfg = {
    purchase: { icon: Sprout, color: C.green, text: `Bought ${fmtKg(t.qtyKg)} kg green` },
    roast: { icon: Flame, color: C.amber, text: `Roasted ${fmtKg(t.greenUsedKg)} kg → ${fmtKg(t.roastedOutputKg)} kg` },
    pack: { icon: Package, color: C.gold, text: `Packed ${fmtKg(t.roastedUsedKg)} kg → ${fmtKg(t.packedOutputKg)} kg` },
  }[t.type];
  const Icon = cfg.icon;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 12.5 }}>
      <Icon size={13} color={cfg.color} style={{ flexShrink: 0 }} />
      <span style={{ color: C.text }}>
        {typeName} — {cfg.text}
      </span>
      <span style={{ marginLeft: "auto", color: C.textFaint, fontSize: 11.5, whiteSpace: "nowrap" }}>
        {t.by} · {timeAgo(t.at)}
      </span>
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/*  Notifications                                                          */
/* ---------------------------------------------------------------------- */

function Notifications({ notifications, lastRead, onMarkRead }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18, maxWidth: 720 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <div style={{ fontFamily: "'Fraunces', serif", fontSize: 24, fontWeight: 600 }}>Notifications</div>
          <div style={{ color: C.textMuted, fontSize: 13.5, marginTop: 3 }}>
            Every new ticket and status change, in one feed.
          </div>
        </div>
        <Button variant="subtle" onClick={onMarkRead}>
          Mark all read
        </Button>
      </div>

      {notifications.length === 0 ? (
        <Card style={{ padding: 18 }}>
          <Empty icon={Bell} title="Nothing yet" sub="You'll see updates here as tickets move through the floor." />
        </Card>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {notifications.map((n) => {
            const unread = new Date(n.at).getTime() > lastRead;
            const Icon = n.type === "new_order" ? PlusCircle : ClipboardList;
            return (
              <Card
                key={n.id}
                style={{
                  padding: "12px 14px",
                  display: "flex",
                  gap: 10,
                  alignItems: "flex-start",
                  borderColor: unread ? C.amberDim : C.borderSoft,
                  background: unread ? C.surfaceAlt : C.surface,
                }}
              >
                <Icon size={15} color={unread ? C.amber : C.textFaint} style={{ marginTop: 2, flexShrink: 0 }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13.5, color: C.text }}>{n.message}</div>
                  <div style={{ fontSize: 11.5, color: C.textFaint, marginTop: 3 }}>
                    {n.by} · {timeAgo(n.at)}
                  </div>
                </div>
                {unread && <span style={{ width: 7, height: 7, borderRadius: 999, background: C.amber, marginTop: 5 }} />}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
