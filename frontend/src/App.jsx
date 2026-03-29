import { useMemo, useState, useEffect } from "react";
import axios from "axios";

const API = "";

function parseMemBytes(val) {
  if (!val) return 0;
  const m = String(val).match(/([\d.]+)\s*(M|G|K)?i?B?/i);
  if (!m) return parseFloat(val) || 0;
  const n = parseFloat(m[1]);
  const u = (m[2] || "").toUpperCase();
  if (u === "G") return n * 1024;
  if (u === "K") return n / 1024;
  return n;
}

const CircularGauge = ({ value, max, label, unit, color }) => {
  color = color || "#38bdf8";
  const pct = Math.min((value / (max || 1)) * 100, 100);
  const r = 38, circ = 2 * Math.PI * r, dash = (pct / 100) * circ;
  const c = pct > 80 ? "#f87171" : pct > 60 ? "#fbbf24" : color;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "8px" }}>
      <svg width="100" height="100" viewBox="0 0 100 100">
        <circle cx="50" cy="50" r={r} fill="none" stroke="rgba(100,116,139,0.15)" strokeWidth="7" />
        <circle cx="50" cy="50" r={r} fill="none" stroke={c} strokeWidth="7"
          strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
          transform="rotate(-90 50 50)"
          style={{ filter: `drop-shadow(0 0 6px ${c})`, transition: "stroke-dasharray 0.7s ease" }} />
        <text x="50" y="46" textAnchor="middle" fill={c} fontSize="18" fontWeight="bold" fontFamily="monospace">{Math.round(pct)}</text>
        <text x="50" y="60" textAnchor="middle" fill="rgba(100,116,139,0.6)" fontSize="9" fontFamily="monospace">{unit}</text>
      </svg>
      <span style={{ fontSize: "11px", color: "rgba(100,116,139,0.8)", fontFamily: "monospace", textTransform: "uppercase", letterSpacing: "0.1em" }}>{label}</span>
    </div>
  );
};

const MiniLineSmall = ({ data, color }) => {
  const w = 64, h = 28, max = Math.max(...data, 1);
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * w},${h - (v / max) * h}`).join(" ");
  return (
    <svg width={w} height={h} style={{ overflow: "visible" }}>
      <polyline points={pts} fill="none" stroke={color || "#34d399"} strokeWidth="1.5"
        style={{ filter: `drop-shadow(0 0 3px ${color || "#34d399"})` }} />
    </svg>
  );
};

function badgeClass(status) {
  const map = {
    Online: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 ring-1 ring-emerald-500/30",
    Estable: "bg-sky-500/15 text-sky-600 dark:text-sky-300 ring-1 ring-sky-500/30",
    Activo: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 ring-1 ring-emerald-500/30",
    Óptimo: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 ring-1 ring-emerald-500/30",
    Suspendido: "bg-rose-500/15 text-rose-600 dark:text-rose-300 ring-1 ring-rose-500/30",
    Mora: "bg-rose-500/15 text-rose-600 dark:text-rose-300 ring-1 ring-rose-500/30",
    "Por vencer": "bg-amber-500/15 text-amber-600 dark:text-amber-300 ring-1 ring-amber-500/30",
    "Alta carga": "bg-amber-500/15 text-amber-600 dark:text-amber-300 ring-1 ring-amber-500/30",
    Alta: "bg-amber-500/15 text-amber-600 dark:text-amber-300 ring-1 ring-amber-500/30",
    Media: "bg-slate-500/10 text-slate-600 dark:text-slate-300 ring-1 ring-slate-500/20",
    Crítica: "bg-rose-500/15 text-rose-600 dark:text-rose-300 ring-1 ring-rose-500/30",
    "Al día": "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 ring-1 ring-emerald-500/30",
  };
  return map[status] || "bg-slate-500/10 text-slate-600 dark:text-slate-200 ring-1 ring-slate-500/20";
}
function Badge({ status }) {
  return <span className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${badgeClass(status)}`}>{status}</span>;
}

const MiniBars = ({ data }) => {
  const max = Math.max(...data);
  return (
    <div className="flex h-36 items-end gap-2">
      {data.map((value, index) => (
        <div key={index} className="flex flex-1 items-end">
          <div className="w-full rounded-t-2xl bg-sky-400/80" style={{ height: `${(value / max) * 100}%` }} />
        </div>
      ))}
    </div>
  );
};

const MiniLine = ({ data }) => {
  const width = 420, height = 140;
  const max = Math.max(...data), min = Math.min(...data);
  const points = data.map((v, i) => {
    const x = (i / (data.length - 1)) * width;
    const y = height - ((v - min) / (max - min || 1)) * (height - 16) - 8;
    return `${x},${y}`;
  }).join(" ");
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-36 w-full">
      <polyline fill="none" stroke="currentColor" strokeWidth="4" points={points}
        className="text-emerald-500" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

// ── Shared card class ──────────────────────────────────────
const CARD = "rounded-[28px] border border-slate-200 bg-white shadow-sm backdrop-blur-sm dark:border-white/10 dark:bg-slate-900/60";
const CARD_INNER = "rounded-2xl border border-slate-200 bg-slate-50 dark:border-white/10 dark:bg-slate-950/60";

function LoginForm({ onLogin, error, isDark, onToggleTheme }) {
  const [user, setUser] = useState("");
  const [pass, setPass] = useState("");
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-5 relative">
      <button onClick={onToggleTheme} className="absolute top-5 right-5 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 px-3 py-2 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 transition">
        {isDark ? "☀ Día" : "☾ Noche"}
      </button>
      <div className={`w-full max-w-sm ${CARD} p-8 shadow-2xl`}>
        <div className="mb-8 text-center">
          <div className="text-xs uppercase tracking-[0.28em] text-sky-500 dark:text-sky-300">HL Internet</div>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">ISP SaaS Control</h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Acceso al panel de administración</p>
        </div>
        <div className="flex flex-col gap-3">
          <input
            className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60 px-4 py-3 text-sm text-slate-900 dark:text-slate-100 outline-none placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-sky-400"
            placeholder="Usuario" value={user} onChange={e => setUser(e.target.value)}
            onKeyDown={e => e.key === "Enter" && onLogin(user, pass)} />
          <input
            className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/60 px-4 py-3 text-sm text-slate-900 dark:text-slate-100 outline-none placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-sky-400"
            placeholder="Contraseña" type="password" value={pass} onChange={e => setPass(e.target.value)}
            onKeyDown={e => e.key === "Enter" && onLogin(user, pass)} />
          {error && <p className="text-center text-sm text-rose-500">{error}</p>}
          <button onClick={() => onLogin(user, pass)}
            className="mt-2 rounded-2xl bg-sky-500 py-3 text-sm font-semibold text-white hover:bg-sky-400 transition">
            Ingresar
          </button>
        </div>
      </div>
    </div>
  );
}

function ISPDashboard({ token, onLogout, isDark, onToggleTheme }) {
  const [selectedTab, setSelectedTab] = useState("Dashboard");
  const [search, setSearch] = useState("");
  const [sideOpen, setSideOpen] = useState(false);

  const [ros, setRos] = useState(null);
  const [ifaces, setIfaces] = useState([]);
  const [loading, setLoading] = useState(false);
  const [mikError, setMikError] = useState("");
  const [cpuHist, setCpuHist] = useState(Array(20).fill(0));
  const headers = { Authorization: "Bearer " + token };

  const fetchMikrotik = async () => {
    setLoading(true); setMikError("");
    try {
      const [r1, r2] = await Promise.all([
        axios.get(API + "/api/mikrotik/resources", { headers }),
        axios.get(API + "/api/mikrotik/interfaces", { headers }).catch(() => ({ data: [] })),
      ]);
      setRos(r1.data);
      setIfaces(Array.isArray(r2.data) ? r2.data : []);
      setCpuHist(h => [...h.slice(1), parseFloat(r1.data["cpu-load"]) || 0]);
    } catch (e) {
      setMikError("Error: " + (e.response?.data?.detail || e.message));
    }
    setLoading(false);
  };

  useEffect(() => { fetchMikrotik(); const t = setInterval(fetchMikrotik, 20000); return () => clearInterval(t); }, []);

  const stats = [
    { title: "Clientes activos", value: "62", delta: "+8.3%", note: "vs. mes anterior" },
    { title: "MRR estimado", value: "$1,248", delta: "+5.1%", note: "ingreso recurrente" },
    { title: "Uso WAN actual", value: "148 Mbps", delta: "72%", note: "de capacidad total" },
    { title: "Uptime global", value: "99.2%", delta: "-0.3%", note: "últimos 30 días" },
  ];
  const infrastructure = [
    { name: "MikroTik RB5009", desc: "Router core · colas · DHCP · WireGuard", status: "Online", ip: "5.0.0.1" },
    { name: "Starlink 1", desc: "WAN principal · 39 ms · 78 Mbps down", status: "Estable", ip: "DHCP" },
    { name: "Starlink 2", desc: "WAN secundaria · 44 ms · 70 Mbps down", status: "Estable", ip: "DHCP" },
    { name: "VPS WireGuard", desc: "IP pública propia · salida segura", status: "Activo", ip: "10.0.0.1" },
  ];
  const sectors = [
    { name: "AP Chachopo", clients: 18, usage: 56, throughput: "34 Mbps", health: "Óptimo" },
    { name: "AP El Horno", clients: 14, usage: 49, throughput: "27 Mbps", health: "Óptimo" },
    { name: "Cerro / Paramito", clients: 16, usage: 82, throughput: "42 Mbps", health: "Alta carga" },
    { name: "Troncal Mocotí", clients: 9, usage: 41, throughput: "19 Mbps", health: "Óptimo" },
  ];
  const revenue = [55, 62, 58, 70, 74, 82, 79, 91, 88, 95, 104, 112];
  const wanLoad = [42, 57, 48, 64, 70, 72, 68, 76, 74, 81, 79, 72];
  const clients = [
    { name: "Luis Chaman Rincón", ip: "5.0.0.107", plan: "5 Mbps", node: "AP Chachopo", status: "Activo", billing: "Al día" },
    { name: "Panadería Central", ip: "5.0.0.118", plan: "8 Mbps", node: "AP El Horno", status: "Activo", billing: "Al día" },
    { name: "Casa Tuñame 03", ip: "5.0.0.133", plan: "4 Mbps", node: "Cerro / Paramito", status: "Suspendido", billing: "Mora" },
    { name: "Posada Mirador", ip: "5.0.0.141", plan: "10 Mbps", node: "Troncal Mocotí", status: "Activo", billing: "Al día" },
    { name: "Ferretería Andina", ip: "5.0.0.152", plan: "6 Mbps", node: "AP Chachopo", status: "Activo", billing: "Por vencer" },
  ];
  const tickets = [
    { title: "Cliente sin navegación en sector El Horno", priority: "Alta", time: "Hace 12 min" },
    { title: "Pérdida intermitente en enlace Cerro / Paramito", priority: "Crítica", time: "Hace 18 min" },
    { title: "Solicitud de upgrade de plan residencial", priority: "Media", time: "Hace 34 min" },
  ];
  const alerts = [
    "Latencia elevada en Cerro / Paramito durante los últimos 10 minutos",
    "1 nodo con pérdida de paquetes superior al 8%",
    "3 clientes con mora próximos a suspensión automática",
    "WAN 2 con menor throughput que el promedio esperado",
  ];
  const navItems = ["Dashboard","Clientes","Red y nodos","Facturación","MikroTik","Tickets","Alertas","Ajustes"];

  const filteredClients = useMemo(() => {
    const term = search.toLowerCase().trim();
    if (!term) return clients;
    return clients.filter(c => [c.name, c.ip, c.node, c.plan, c.billing].join(" ").toLowerCase().includes(term));
  }, [search]);

  const cpuLoad = parseFloat(ros?.["cpu-load"]) || 0;
  const memTotal = parseMemBytes(ros?.["total-memory"]);
  const memUsed = memTotal - parseMemBytes(ros?.["free-memory"]);
  const diskTotal = parseMemBytes(ros?.["total-hdd-space"]);
  const diskUsed = diskTotal - parseMemBytes(ros?.["free-hdd-space"]);

  const ClientsTable = ({ list }) => (
    <div className="overflow-x-auto">
      <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-white/10 min-w-[600px]">
        <div className="grid grid-cols-6 gap-4 bg-slate-100 dark:bg-slate-950/80 px-4 py-3 text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
          <div>Cliente</div><div>IP</div><div>Plan</div><div>Nodo</div><div>Servicio</div><div>Facturación</div>
        </div>
        {list.map(client => (
          <div key={client.ip} className="grid grid-cols-6 gap-4 border-t border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900/40 px-4 py-4 text-sm">
            <div className="font-medium text-slate-900 dark:text-slate-100">{client.name}</div>
            <div className="text-slate-600 dark:text-slate-300">{client.ip}</div>
            <div className="text-slate-600 dark:text-slate-300">{client.plan}</div>
            <div className="text-slate-600 dark:text-slate-300">{client.node}</div>
            <div><Badge status={client.status} /></div>
            <div><Badge status={client.billing} /></div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderDashboard = () => (
    <>
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {stats.map(item => (
          <div key={item.title} className={`${CARD} p-5`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">{item.title}</p>
                <div className="mt-3 text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">{item.value}</div>
              </div>
              <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-600 dark:text-emerald-300">{item.delta}</span>
            </div>
            <p className="mt-3 text-sm text-slate-400 dark:text-slate-500">{item.note}</p>
          </div>
        ))}
      </section>

      <section className="mt-6 grid gap-6 xl:grid-cols-[1.35fr_1fr]">
        <div className={`${CARD} p-6`}>
          <div className="mb-5 flex items-center justify-between">
            <div><h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Analítica de facturación</h3><p className="text-sm text-slate-500 dark:text-slate-400">Comportamiento estimado del ingreso mensual</p></div>
            <span className="rounded-full bg-slate-100 dark:bg-white/10 px-3 py-1 text-xs text-slate-600 dark:text-slate-300">Últimos 12 meses</span>
          </div>
          <MiniBars data={revenue} />
          <div className="mt-4 grid grid-cols-4 gap-3 text-xs text-slate-400 md:grid-cols-6 xl:grid-cols-12">
            {["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"].map(m => <div key={m} className="text-center">{m}</div>)}
          </div>
        </div>
        <div className={`${CARD} p-6`}>
          <div className="mb-5 flex items-center justify-between">
            <div><h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Carga WAN</h3><p className="text-sm text-slate-500 dark:text-slate-400">Tendencia de uso agregado</p></div>
            <span className="rounded-full bg-amber-500/10 px-3 py-1 text-xs text-amber-600 dark:text-amber-300">Pico 81%</span>
          </div>
          <MiniLine data={wanLoad} />
          <div className="mt-4 flex items-center justify-between text-sm text-slate-400 dark:text-slate-500">
            <span>Mín. 42%</span><span>Prom. 67%</span><span>Máx. 81%</span>
          </div>
        </div>
      </section>

      <section className="mt-6 grid gap-6 xl:grid-cols-[1.3fr_0.9fr]">
        <div className={`${CARD} p-6`}>
          <div className="mb-6 flex items-center justify-between">
            <div><h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Infraestructura crítica</h3><p className="text-sm text-slate-500 dark:text-slate-400">Router core, WAN y túneles principales</p></div>
            <button className="rounded-2xl border border-slate-200 dark:border-white/10 px-3 py-2 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5">Ver inventario</button>
          </div>
          <div className="space-y-4">
            {infrastructure.map(item => (
              <div key={item.name} className={`flex flex-col gap-4 ${CARD_INNER} p-4 lg:flex-row lg:items-center lg:justify-between`}>
                <div>
                  <div className="text-base font-medium text-slate-900 dark:text-slate-100">{item.name}</div>
                  <div className="mt-1 text-sm text-slate-500 dark:text-slate-400">{item.desc}</div>
                  <div className="mt-2 text-xs text-slate-400 dark:text-slate-500">IP / referencia: {item.ip}</div>
                </div>
                <Badge status={item.status} />
              </div>
            ))}
          </div>
        </div>
        <div className={`${CARD} p-6`}>
          <div className="mb-4"><h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Alertas operativas</h3><p className="text-sm text-slate-500 dark:text-slate-400">Eventos priorizados por impacto</p></div>
          <div className="space-y-3">
            {alerts.map((alert, i) => <div key={i} className="rounded-2xl border border-rose-200 dark:border-rose-500/20 bg-rose-50 dark:bg-rose-500/10 p-4 text-sm text-rose-700 dark:text-rose-100">{alert}</div>)}
          </div>
        </div>
      </section>

      <section className="mt-6 grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <div className={`${CARD} p-6`}>
          <div className="mb-5 flex items-center justify-between">
            <div><h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Sectores y capacidad</h3><p className="text-sm text-slate-500 dark:text-slate-400">Cargas por zona de cobertura y throughput estimado</p></div>
            <button className="rounded-2xl border border-slate-200 dark:border-white/10 px-3 py-2 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5">Ver mapa</button>
          </div>
          <div className="space-y-4">
            {sectors.map(sector => (
              <div key={sector.name} className={`${CARD_INNER} p-4`}>
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <div>
                    <div className="font-medium text-slate-900 dark:text-slate-100">{sector.name}</div>
                    <div className="mt-1 text-sm text-slate-500 dark:text-slate-400">{sector.clients} clientes · {sector.throughput} · uso {sector.usage}%</div>
                  </div>
                  <Badge status={sector.health} />
                </div>
                <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                  <div className={`h-full rounded-full ${sector.health === "Alta carga" ? "bg-amber-400" : "bg-emerald-400"}`} style={{ width: `${sector.usage}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="grid gap-6">
          <div className={`${CARD} p-6`}>
            <div className="mb-4"><h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Tickets recientes</h3><p className="text-sm text-slate-500 dark:text-slate-400">Incidencias y solicitudes de soporte</p></div>
            <div className="space-y-3">
              {tickets.map((ticket, i) => (
                <div key={i} className={`${CARD_INNER} p-4`}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="font-medium text-slate-900 dark:text-slate-100">{ticket.title}</div>
                      <div className="mt-1 text-sm text-slate-500 dark:text-slate-400">{ticket.time}</div>
                    </div>
                    <Badge status={ticket.priority} />
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className={`${CARD} p-6`}>
            <div className="mb-4"><h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Acciones rápidas</h3><p className="text-sm text-slate-500 dark:text-slate-400">Operaciones frecuentes sobre la red</p></div>
            <div className="grid gap-3">
              {["Activar cliente","Suspender servicio","Sincronizar colas","Importar leases","Generar factura","Enviar alerta Telegram","Reiniciar AP remoto","Abrir ticket técnico"].map(action => (
                <button key={action} className={`${CARD_INNER} px-4 py-3 text-left text-sm text-slate-700 dark:text-slate-200 transition hover:bg-slate-100 dark:hover:bg-white/10`}>{action}</button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className={`mt-6 ${CARD} p-6`}>
        <div className="mb-5 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div><h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Gestión de clientes</h3><p className="text-sm text-slate-500 dark:text-slate-400">Búsqueda, estado comercial y nodo asignado</p></div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input value={search} onChange={e => setSearch(e.target.value)}
              className="w-full rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-950/60 px-4 py-3 text-sm text-slate-900 dark:text-slate-100 outline-none placeholder:text-slate-400 dark:placeholder:text-slate-500 sm:w-72"
              placeholder="Buscar cliente, IP, plan o nodo" />
            <button className="rounded-2xl border border-slate-200 dark:border-white/10 px-4 py-3 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5">Filtrar</button>
          </div>
        </div>
        <ClientsTable list={filteredClients} />
      </section>
    </>
  );

  const renderMikrotik = () => (
    <div className="flex flex-col gap-6">
      {mikError && <div className="rounded-2xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 p-4 text-sm text-rose-700 dark:text-rose-200">{mikError}</div>}
      <div className={`${CARD} p-6`}>
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Recursos del sistema</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">{ros?.["board-name"] || "—"} · RouterOS {ros?.version || "—"}</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-xs text-emerald-500">
              <span style={{ display: "inline-block", width: 6, height: 6, borderRadius: "50%", background: "#34d399", boxShadow: "0 0 6px #34d399" }} />LIVE
            </div>
            <button onClick={fetchMikrotik} disabled={loading}
              className="rounded-2xl border border-slate-200 dark:border-white/10 px-3 py-2 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5 disabled:opacity-40">
              {loading ? "..." : "Sync"}
            </button>
          </div>
        </div>
        <div className="flex flex-wrap gap-8 justify-center items-start">
          <CircularGauge value={cpuLoad} max={100} label="CPU" unit="%" color="#38bdf8" />
          <CircularGauge value={memUsed} max={memTotal || 1} label="RAM" unit="MB" color="#34d399" />
          <CircularGauge value={diskUsed} max={diskTotal || 1} label="Disco" unit="MB" color="#a78bfa" />
          <div className="flex flex-col gap-4 justify-center">
            <div>
              <div className="text-xs text-slate-400 dark:text-slate-500 mb-1 font-mono uppercase tracking-wider">CPU History</div>
              <MiniLineSmall data={cpuHist} color="#38bdf8" />
            </div>
            <div className="text-xs text-slate-400 dark:text-slate-500 font-mono space-y-1">
              <div>RAM: {memUsed.toFixed(0)}/{memTotal.toFixed(0)} MB</div>
              <div>DISK: {diskUsed.toFixed(0)}/{diskTotal.toFixed(0)} MB</div>
              <div>Uptime: {ros?.uptime || "—"}</div>
              <div>CPU: {ros?.["cpu-frequency"] || "—"}</div>
            </div>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
        {[
          { label: "Board", value: ros?.["board-name"] || "—" },
          { label: "Arch", value: ros?.["architecture-name"] || "—" },
          { label: "RouterOS", value: ros?.version?.split(" ")[0] || "—" },
          { label: "Uptime", value: ros?.uptime || "—" },
          { label: "CPU Freq", value: ros?.["cpu-frequency"] || "—" },
          { label: "Interfaces", value: String(ifaces.length || "—") },
        ].map(({ label, value }) => (
          <div key={label} className={`${CARD} p-4`}>
            <div className="text-xs text-slate-400 dark:text-slate-500 uppercase tracking-wide">{label}</div>
            <div className="mt-2 text-base font-semibold text-slate-900 dark:text-slate-100 break-all">{value}</div>
          </div>
        ))}
      </div>
      <div className={`${CARD} p-6`}>
        <h3 className="mb-4 text-lg font-semibold text-slate-900 dark:text-slate-100">Interfaces de red</h3>
        {ifaces.length === 0
          ? <p className="text-sm text-slate-400">{loading ? "Cargando..." : "Sin datos"}</p>
          : <div className="space-y-3">
            {ifaces.map((iface, idx) => (
              <div key={idx} className={`flex flex-wrap items-center gap-3 ${CARD_INNER} px-4 py-3`}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: iface.running ? "#34d399" : "#f87171", boxShadow: `0 0 6px ${iface.running ? "#34d399" : "#f87171"}`, flexShrink: 0 }} />
                <span className="flex-1 font-medium text-sm text-slate-900 dark:text-slate-100 min-w-[80px]">{iface.name}</span>
                <span className="rounded-full bg-sky-500/15 text-sky-600 dark:text-sky-300 ring-1 ring-sky-500/30 px-2 py-0.5 text-xs">{iface.type}</span>
                <span className="ml-auto text-xs text-slate-400 font-mono">
                  RX {(parseFloat(iface["rx-byte"] || 0) / 1e6).toFixed(1)} MB &nbsp; TX {(parseFloat(iface["tx-byte"] || 0) / 1e6).toFixed(1)} MB
                </span>
              </div>
            ))}
          </div>
        }
      </div>
    </div>
  );

  const tabContent = {
    "Dashboard": renderDashboard(),
    "Clientes": (
      <div className={`${CARD} p-6`}>
        <div className="mb-5 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div><h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Gestión de clientes</h3><p className="text-sm text-slate-500 dark:text-slate-400">Búsqueda, estado comercial y nodo asignado</p></div>
          <div className="flex gap-3">
            <input value={search} onChange={e => setSearch(e.target.value)}
              className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-950/60 px-4 py-3 text-sm text-slate-900 dark:text-slate-100 outline-none placeholder:text-slate-400 dark:placeholder:text-slate-500 w-72"
              placeholder="Buscar cliente, IP, plan o nodo" />
          </div>
        </div>
        <ClientsTable list={filteredClients} />
      </div>
    ),
    "Red y nodos": (
      <div className={`${CARD} p-6`}>
        <div className="mb-5 flex items-center justify-between">
          <div><h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Sectores y capacidad</h3><p className="text-sm text-slate-500 dark:text-slate-400">Cargas por zona de cobertura</p></div>
        </div>
        <div className="space-y-4">
          {sectors.map(sector => (
            <div key={sector.name} className={`${CARD_INNER} p-4`}>
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div>
                  <div className="font-medium text-slate-900 dark:text-slate-100">{sector.name}</div>
                  <div className="mt-1 text-sm text-slate-500 dark:text-slate-400">{sector.clients} clientes · {sector.throughput} · uso {sector.usage}%</div>
                </div>
                <Badge status={sector.health} />
              </div>
              <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
                <div className={`h-full rounded-full ${sector.health === "Alta carga" ? "bg-amber-400" : "bg-emerald-400"}`} style={{ width: `${sector.usage}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    ),
    "Facturación": (
      <div className="grid gap-6 xl:grid-cols-[1.35fr_1fr]">
        <div className={`${CARD} p-6`}>
          <div className="mb-5"><h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Analítica de facturación</h3><p className="text-sm text-slate-500 dark:text-slate-400">Comportamiento estimado del ingreso mensual</p></div>
          <MiniBars data={revenue} />
          <div className="mt-4 grid grid-cols-12 gap-1 text-xs text-slate-400 text-center">
            {["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"].map(m => <div key={m}>{m}</div>)}
          </div>
        </div>
        <div className={`${CARD} p-6`}>
          <div className="mb-5"><h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Carga WAN</h3></div>
          <MiniLine data={wanLoad} />
          <div className="mt-4 flex justify-between text-sm text-slate-400"><span>Mín. 42%</span><span>Prom. 67%</span><span>Máx. 81%</span></div>
        </div>
      </div>
    ),
    "MikroTik": renderMikrotik(),
    "Tickets": (
      <div className={`${CARD} p-6`}>
        <div className="mb-4"><h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Tickets recientes</h3></div>
        <div className="space-y-3">
          {tickets.map((ticket, i) => (
            <div key={i} className={`${CARD_INNER} p-4`}>
              <div className="flex items-start justify-between gap-3">
                <div><div className="font-medium text-slate-900 dark:text-slate-100">{ticket.title}</div><div className="mt-1 text-sm text-slate-500 dark:text-slate-400">{ticket.time}</div></div>
                <Badge status={ticket.priority} />
              </div>
            </div>
          ))}
        </div>
      </div>
    ),
    "Alertas": (
      <div className={`${CARD} p-6`}>
        <div className="mb-4"><h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Alertas operativas</h3></div>
        <div className="space-y-3">
          {alerts.map((alert, i) => <div key={i} className="rounded-2xl border border-rose-200 dark:border-rose-500/20 bg-rose-50 dark:bg-rose-500/10 p-4 text-sm text-rose-700 dark:text-rose-100">{alert}</div>)}
        </div>
      </div>
    ),
    "Ajustes": (
      <div className={`${CARD} p-6`}>
        <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4">Ajustes</h3>
        <p className="text-sm text-slate-400">Sección en construcción.</p>
      </div>
    ),
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <div className="flex min-h-screen relative">
        {sideOpen && <div className="fixed inset-0 z-20 bg-black/40 lg:hidden" onClick={() => setSideOpen(false)} />}

        <aside className={`fixed inset-y-0 left-0 z-30 w-80 border-r border-slate-200 dark:border-white/10 bg-white dark:bg-[#060d18] px-6 py-7 backdrop-blur-xl flex flex-col transform transition-transform duration-300 lg:translate-x-0 lg:static lg:z-auto ${sideOpen ? "translate-x-0" : "-translate-x-full"}`}>
          <div className="mb-8">
            <div className="text-xs uppercase tracking-[0.28em] text-sky-500 dark:text-sky-300">HL Internet</div>
            <h1 className="mt-3 text-2xl font-semibold tracking-tight">ISP SaaS Control</h1>
            <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">Plataforma centralizada para monitoreo, clientes, nodos, facturación y operación técnica.</p>
          </div>

          <div className="mb-6 rounded-3xl border border-sky-500/20 bg-sky-500/10 p-4">
            <div className="text-sm text-sky-600 dark:text-sky-200">Operación actual</div>
            <div className="mt-2 text-3xl font-semibold">Estable</div>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">2 WAN activas · 1 túnel WireGuard · 4 alertas abiertas</p>
          </div>

          <nav className="flex-1 space-y-2 overflow-y-auto">
            {navItems.map(item => (
              <button key={item} onClick={() => { setSelectedTab(item); setSideOpen(false); }}
                className={`flex w-full items-center justify-between rounded-2xl px-4 py-3 text-left text-sm transition ${selectedTab === item ? "bg-sky-500/15 text-sky-700 dark:text-sky-200 ring-1 ring-sky-500/30" : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5"}`}>
                <span>{item}</span>
                {item === "Alertas" && <span className="rounded-full bg-rose-500/20 px-2 py-0.5 text-xs text-rose-500 dark:text-rose-300">4</span>}
              </button>
            ))}
          </nav>

          <div className="mt-6 rounded-3xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 p-4">
            <div className="flex items-center justify-between">
              <div><div className="text-sm font-medium">Disponibilidad</div><div className="mt-1 text-xs text-slate-400">Últimos 30 días</div></div>
              <div className="text-lg font-semibold text-emerald-500 dark:text-emerald-300">99.2%</div>
            </div>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
              <div className="h-full w-[84%] rounded-full bg-emerald-400" />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <div className={`${CARD_INNER} p-3`}><div className="text-slate-400">Clientes</div><div className="mt-1 font-semibold">62</div></div>
              <div className={`${CARD_INNER} p-3`}><div className="text-slate-400">Nodos</div><div className="mt-1 font-semibold">8</div></div>
            </div>
          </div>

          <div className="mt-4 flex gap-2">
            <button onClick={onToggleTheme}
              className="flex-1 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3 py-2 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 transition">
              {isDark ? "☀ Modo día" : "☾ Modo noche"}
            </button>
            <button onClick={onLogout}
              className="flex-1 rounded-2xl border border-rose-200 dark:border-rose-500/20 bg-rose-50 dark:bg-rose-500/5 px-3 py-2 text-sm font-medium text-rose-600 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-500/10 transition">
              Salir
            </button>
          </div>
        </aside>

        <main className="flex-1 min-w-0 p-5 md:p-8 xl:p-10 lg:ml-0">
          <header className="mb-8 flex flex-col gap-4 2xl:flex-row 2xl:items-center 2xl:justify-between">
            <div className="flex items-center gap-4">
              <button onClick={() => setSideOpen(o => !o)} className="lg:hidden rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 px-3 py-2 text-slate-600 dark:text-slate-300">☰</button>
              <div>
                <div className="text-sm text-sky-500 dark:text-sky-300">{selectedTab}</div>
                <h2 className="mt-1 text-2xl font-semibold tracking-tight md:text-3xl">Dashboard profesional para operación ISP</h2>
                <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500 dark:text-slate-400">Interfaz moderna orientada a redes MikroTik, monitoreo WAN, gestión de clientes, cobranza, alertas y control operativo en tiempo real.</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 md:flex md:items-center">
              <button onClick={fetchMikrotik} disabled={loading}
                className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 px-4 py-3 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/10 disabled:opacity-40">
                {loading ? "Sincronizando..." : "Sincronizar MikroTik"}
              </button>
              <button className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 px-4 py-3 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/10">Exportar reporte</button>
              <button className="rounded-2xl bg-sky-500 px-4 py-3 text-sm font-medium text-white hover:bg-sky-400">Registrar cliente</button>
              <button onClick={onToggleTheme}
                className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 px-4 py-3 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/10">
                {isDark ? "☀" : "☾"}
              </button>
              <button onClick={onLogout}
                className="rounded-2xl border border-rose-200 dark:border-rose-500/20 bg-rose-50 dark:bg-rose-500/5 px-4 py-3 text-sm font-medium text-rose-600 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-500/10 transition">
                Logout
              </button>
            </div>
          </header>

          {tabContent[selectedTab]}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem("mt_token") || "");
  const [loginError, setLoginError] = useState("");
  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem("mt_theme");
    return saved ? saved === "dark" : true;
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
    localStorage.setItem("mt_theme", isDark ? "dark" : "light");
  }, [isDark]);

  const handleLogin = async (user, pass) => {
    setLoginError("");
    try {
      const fd = new FormData();
      fd.append("username", user);
      fd.append("password", pass);
      const res = await axios.post(API + "/api/auth/token", fd);
      setToken(res.data.access_token);
      localStorage.setItem("mt_token", res.data.access_token);
    } catch (e) {
      setLoginError(e.response?.data?.detail || "Credenciales incorrectas");
    }
  };

  const handleLogout = () => { setToken(""); localStorage.removeItem("mt_token"); };
  const toggleTheme = () => setIsDark(d => !d);

  if (!token) return <LoginForm onLogin={handleLogin} error={loginError} isDark={isDark} onToggleTheme={toggleTheme} />;
  return <ISPDashboard token={token} onLogout={handleLogout} isDark={isDark} onToggleTheme={toggleTheme} />;
}
