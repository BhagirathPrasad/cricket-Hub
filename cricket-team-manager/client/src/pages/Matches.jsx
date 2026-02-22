import { useEffect, useState, useCallback, useMemo, useRef } from "react";
import { MapContainer, TileLayer, Marker, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import api from "../services/api";
import Layout from "../components/Layout";
import { useAuth } from "../context/AuthContext";
import { toast } from "react-toastify";

/* =====================================================
   FIX LEAFLET DEFAULT ICON (common Vite issue)
===================================================== */
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
    iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
    shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

/* =====================================================
   CONSTANTS
===================================================== */

const STATUS_STYLES = {
    upcoming: "bg-blue-100 text-blue-700 border border-blue-200",
    completed: "bg-green-100 text-green-700 border border-green-200",
    cancelled: "bg-red-100 text-red-600 border border-red-200",
};

const DEFAULT_CENTER = [20.5937, 78.9629]; // India center

/* =====================================================
   HELPERS
===================================================== */

const formatDate = (date) =>
    new Date(date).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });

const formatTime = (t) => {
    if (!t) return "";
    const [h, m] = t.split(":");
    const hour = parseInt(h);
    const ampm = hour >= 12 ? "PM" : "AM";
    return `${hour % 12 || 12}:${m} ${ampm}`;
};

const canDelete = (user, matchTeam) => {
    if (!user) return false;
    if (user.role === "admin") return true;
    if (user.role === "leader") {
        const id = matchTeam?._id || matchTeam;
        return (
            user.team === id ||
            user.team?._id === id ||
            String(user.team) === String(id)
        );
    }
    return false;
};

const apiError = (err) =>
    err?.response?.data?.message || err?.message || "Something went wrong";

/* =====================================================
   MAP CLICK HANDLER (child component)
===================================================== */

const MapClickHandler = ({ onLocationPicked }) => {
    useMapEvents({
        click(e) {
            onLocationPicked(e.latlng.lat, e.latlng.lng);
        },
    });
    return null;
};

/* =====================================================
   SCHEDULE MATCH MODAL
===================================================== */

const ScheduleModal = ({ onClose, onSuccess }) => {
    const [form, setForm] = useState({
        opponent: "",
        date: "",
        time: "",
        address: "",
    });
    const [pin, setPin] = useState(null);          // { lat, lng }
    const [searching, setSearching] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const mapRef = useRef(null);

    /* ---- Address Search (Nominatim — free) ---- */
    const searchAddress = useCallback(async () => {
        if (!form.address.trim()) return;
        try {
            setSearching(true);
            const res = await fetch(
                `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(form.address)}&limit=1`,
                { headers: { Accept: "application/json" } }
            );
            const data = await res.json();
            if (data.length > 0) {
                const { lat, lon, display_name } = data[0];
                const latlng = { lat: parseFloat(lat), lng: parseFloat(lon) };
                setPin(latlng);
                setForm((f) => ({ ...f, address: display_name }));
                mapRef.current?.flyTo([latlng.lat, latlng.lng], 14);
            } else {
                toast.warn("Location not found. Try a different address.");
            }
        } catch {
            toast.error("Address search failed");
        } finally {
            setSearching(false);
        }
    }, [form.address]);

    /* ---- Map click → set pin ---- */
    const handleMapClick = useCallback(async (lat, lng) => {
        setPin({ lat, lng });
        // Reverse geocode
        try {
            const res = await fetch(
                `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`,
                { headers: { Accept: "application/json" } }
            );
            const data = await res.json();
            if (data.display_name) {
                setForm((f) => ({ ...f, address: data.display_name }));
            }
        } catch {
            // silently ignore reverse geocode errors
        }
    }, []);

    /* ---- Submit ---- */
    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!form.opponent.trim()) return toast.error("Opponent name required");
        if (!form.date) return toast.error("Match date required");
        if (!form.time) return toast.error("Match time required");

        try {
            setSubmitting(true);
            await api.post("/matches", {
                opponent: form.opponent.trim(),
                date: form.date,
                time: form.time,
                location: {
                    address: form.address,
                    coordinates: pin ? [pin.lng, pin.lat] : [0, 0],
                },
            });
            toast.success("Match scheduled! 🏏");
            onSuccess();
            onClose();
        } catch (err) {
            toast.error(apiError(err));
        } finally {
            setSubmitting(false);
        }
    };

    /* ---- Render ---- */
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto">

                {/* Header */}
                <div className="flex justify-between items-center p-6 border-b">
                    <h2 className="text-2xl font-bold">📅 Schedule a Match</h2>
                    <button
                        onClick={onClose}
                        className="text-gray-400 hover:text-gray-700 text-2xl font-bold"
                    >
                        ×
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-5">

                    {/* Opponent */}
                    <div>
                        <label className="block text-sm font-semibold mb-1">Opponent Team *</label>
                        <input
                            type="text"
                            placeholder="e.g. Mumbai Strikers"
                            value={form.opponent}
                            onChange={(e) => setForm((f) => ({ ...f, opponent: e.target.value }))}
                            className="w-full border rounded-lg px-4 py-2 focus:ring-2 focus:ring-indigo-400 outline-none"
                            required
                        />
                    </div>

                    {/* Date + Time */}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-semibold mb-1">Match Date *</label>
                            <input
                                type="date"
                                value={form.date}
                                min={new Date().toISOString().split("T")[0]}
                                onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                                className="w-full border rounded-lg px-4 py-2 focus:ring-2 focus:ring-indigo-400 outline-none"
                                required
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-semibold mb-1">Match Time *</label>
                            <input
                                type="time"
                                value={form.time}
                                onChange={(e) => setForm((f) => ({ ...f, time: e.target.value }))}
                                className="w-full border rounded-lg px-4 py-2 focus:ring-2 focus:ring-indigo-400 outline-none"
                                required
                            />
                        </div>
                    </div>

                    {/* Address Search */}
                    <div>
                        <label className="block text-sm font-semibold mb-1">Location</label>
                        <div className="flex gap-2">
                            <input
                                type="text"
                                placeholder="Search address or click on map…"
                                value={form.address}
                                onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                                onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), searchAddress())}
                                className="flex-1 border rounded-lg px-4 py-2 focus:ring-2 focus:ring-indigo-400 outline-none"
                            />
                            <button
                                type="button"
                                onClick={searchAddress}
                                disabled={searching}
                                className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 disabled:opacity-50 whitespace-nowrap"
                            >
                                {searching ? "…" : "Search"}
                            </button>
                        </div>
                    </div>

                    {/* Interactive Map */}
                    <div>
                        <p className="text-xs text-gray-500 mb-2">
                            📍 Click anywhere on the map to drop a pin, or search above
                        </p>
                        <div className="rounded-xl overflow-hidden border h-64">
                            <MapContainer
                                center={pin ? [pin.lat, pin.lng] : DEFAULT_CENTER}
                                zoom={pin ? 14 : 5}
                                style={{ height: "100%", width: "100%" }}
                                ref={mapRef}
                            >
                                <TileLayer
                                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                />
                                <MapClickHandler onLocationPicked={handleMapClick} />
                                {pin && <Marker position={[pin.lat, pin.lng]} />}
                            </MapContainer>
                        </div>
                    </div>

                    {/* Submit */}
                    <div className="flex justify-end gap-3 pt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-5 py-2 border rounded-lg hover:bg-gray-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={submitting}
                            className="px-6 py-2 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 disabled:opacity-50"
                        >
                            {submitting ? "Scheduling…" : "Schedule Match 🏏"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

/* =====================================================
   MATCH CARD
===================================================== */

const MatchCard = ({ match, user, onDelete }) => {
    const fDate = useMemo(() => formatDate(match.date), [match.date]);
    const fTime = useMemo(() => formatTime(match.time), [match.time]);
    const deletable = useMemo(() => canDelete(user, match.team), [user, match.team]);

    const coords = match.location?.coordinates;
    const hasCoords = coords && (coords[0] !== 0 || coords[1] !== 0);
    const mapsUrl = hasCoords
        ? `https://www.google.com/maps?q=${coords[1]},${coords[0]}`
        : match.location?.address
            ? `https://www.google.com/maps/search/${encodeURIComponent(match.location.address)}`
            : null;

    return (
        <div className="bg-white rounded-2xl shadow-sm hover:shadow-lg transition-all duration-200 overflow-hidden border border-gray-100 group">

            {/* Color bar based on status */}
            <div className={`h-1.5 w-full ${match.status === "upcoming" ? "bg-indigo-500" :
                    match.status === "completed" ? "bg-green-500" : "bg-red-400"
                }`} />

            <div className="p-5">
                {/* Top row */}
                <div className="flex justify-between items-start mb-3">
                    <div>
                        <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">
                            {match.team?.name || "Team"}
                        </p>
                        <h3 className="text-lg font-bold mt-0.5">vs {match.opponent}</h3>
                    </div>
                    <span className={`px-2 py-1 rounded-full text-xs font-bold ${STATUS_STYLES[match.status] || "bg-gray-100 text-gray-600"}`}>
                        {match.status?.toUpperCase()}
                    </span>
                </div>

                {/* Date & Time */}
                <div className="flex items-center gap-2 text-gray-600 text-sm mb-2">
                    <span>📅</span>
                    <span className="font-medium">{fDate}</span>
                    {fTime && (
                        <>
                            <span className="text-gray-300">•</span>
                            <span>⏰ {fTime}</span>
                        </>
                    )}
                </div>

                {/* Location */}
                {(match.location?.address || hasCoords) && (
                    <div className="flex items-start gap-2 text-gray-600 text-sm mb-3">
                        <span className="mt-0.5">📍</span>
                        <span className="line-clamp-2 flex-1">
                            {match.location?.address || "Location set"}
                        </span>
                    </div>
                )}

                {/* Map Link & Delete */}
                <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-50">
                    {mapsUrl ? (
                        <a
                            href={mapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-indigo-600 font-semibold hover:underline flex items-center gap-1"
                        >
                            🗺 View on Map
                        </a>
                    ) : (
                        <span className="text-xs text-gray-300">No location set</span>
                    )}

                    {deletable && (
                        <button
                            onClick={() => onDelete(match._id)}
                            className="text-xs text-red-400 hover:text-red-600 font-medium opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                            🗑 Delete
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};

/* =====================================================
   MAIN PAGE
===================================================== */

const Matches = () => {
    const { user } = useAuth();

    const [matches, setMatches] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [showModal, setShowModal] = useState(false);
    const [filter, setFilter] = useState("all"); // all | upcoming | completed

    const isLeaderOrAdmin = user?.role === "leader" || user?.role === "admin";

    /* ---------- FETCH ---------- */

    const fetchMatches = useCallback(async () => {
        try {
            setLoading(true);
            setError("");
            const res = await api.get("/matches");
            setMatches(res.data?.data?.matches || res.data?.data || []);
        } catch (err) {
            setError(apiError(err));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { fetchMatches(); }, [fetchMatches]);

    /* ---------- DELETE (optimistic) ---------- */

    const handleDelete = useCallback(async (id) => {
        if (!window.confirm("Permanently delete this match?")) return;
        const prev = matches;
        setMatches((m) => m.filter((x) => x._id !== id));
        try {
            await api.delete(`/matches/${id}`);
            toast.success("Match deleted");
        } catch (err) {
            setMatches(prev);
            toast.error(apiError(err));
        }
    }, [matches]);

    /* ---------- FILTER + SORT ---------- */

    const displayed = useMemo(() => {
        const filtered = filter === "all"
            ? matches
            : matches.filter((m) => m.status === filter);
        return [...filtered].sort((a, b) => new Date(a.date) - new Date(b.date));
    }, [matches, filter]);

    /* ---------- UI ---------- */

    if (loading) {
        return (
            <Layout>
                <div className="text-center py-20 font-semibold text-gray-500">
                    Loading matches…
                </div>
            </Layout>
        );
    }

    return (
        <Layout>
            {/* Header */}
            <div className="flex flex-wrap gap-3 justify-between items-center mb-6">
                <div>
                    <h1 className="text-3xl font-bold">Matches 🏏</h1>
                    <p className="text-sm text-gray-500 mt-1">
                        {matches.length} match{matches.length !== 1 ? "es" : ""} total
                    </p>
                </div>

                <div className="flex gap-2 flex-wrap">
                    {/* Filter tabs */}
                    {["all", "upcoming", "completed"].map((f) => (
                        <button
                            key={f}
                            onClick={() => setFilter(f)}
                            className={`px-4 py-1.5 rounded-full text-sm font-medium border transition
                            ${filter === f
                                    ? "bg-indigo-600 text-white border-indigo-600"
                                    : "bg-white text-gray-600 border-gray-300 hover:border-indigo-400"
                                }`}
                        >
                            {f.charAt(0).toUpperCase() + f.slice(1)}
                        </button>
                    ))}

                    <button
                        onClick={fetchMatches}
                        className="px-4 py-1.5 rounded-full text-sm font-medium bg-white border border-gray-300 hover:border-blue-400 text-gray-600"
                    >
                        ↺ Refresh
                    </button>

                    {/* Schedule (leader/admin only) */}
                    {isLeaderOrAdmin && (
                        <button
                            onClick={() => setShowModal(true)}
                            className="px-5 py-1.5 rounded-full text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition"
                        >
                            + Schedule Match
                        </button>
                    )}
                </div>
            </div>

            {/* Error */}
            {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-xl mb-6">
                    {error}
                </div>
            )}

            {/* Grid */}
            {displayed.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                    {displayed.map((match) => (
                        <MatchCard
                            key={match._id}
                            match={match}
                            user={user}
                            onDelete={handleDelete}
                        />
                    ))}
                </div>
            ) : (
                <div className="text-center py-20 text-gray-400">
                    <p className="text-5xl mb-4">🏏</p>
                    <p className="text-lg font-semibold">No matches found</p>
                    {isLeaderOrAdmin && (
                        <p className="text-sm mt-2">
                            Click <span className="font-medium text-indigo-600">"+ Schedule Match"</span> to add one
                        </p>
                    )}
                    {!isLeaderOrAdmin && (
                        <p className="text-sm mt-2">Matches scheduled by leaders will appear here</p>
                    )}
                </div>
            )}

            {/* Modal */}
            {showModal && (
                <ScheduleModal
                    onClose={() => setShowModal(false)}
                    onSuccess={fetchMatches}
                />
            )}
        </Layout>
    );
};

export default Matches;
