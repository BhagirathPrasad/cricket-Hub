import { useEffect, useRef, useState, useCallback } from "react";
import { io } from "socket.io-client";
import api from "../services/api";
import Layout from "../components/Layout";
import { useAuth } from "../context/AuthContext";

/* ─── role badge colors ─────────────────────────── */
const ROLE_BADGE = {
    admin: "bg-red-100 text-red-700",
    leader: "bg-yellow-100 text-yellow-700",
    player: "bg-indigo-100 text-indigo-700",
};

/* ─── format timestamp ──────────────────────────── */
const fmtTime = (iso) =>
    new Date(iso).toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
    });

/* ─── single message bubble ─────────────────────── */
const MessageBubble = ({ msg, currentUserId }) => {
    const isMine = msg.sender?._id === currentUserId ||
        msg.sender?._id === String(currentUserId);
    return (
        <div className={`flex ${isMine ? "justify-end" : "justify-start"} mb-3`}>
            <div className={`max-w-[72%] ${isMine ? "items-end" : "items-start"} flex flex-col`}>
                {!isMine && (
                    <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-semibold text-gray-700">
                            {msg.sender?.username || "Unknown"}
                        </span>
                        <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${ROLE_BADGE[msg.sender?.role] || "bg-gray-100 text-gray-500"}`}>
                            {msg.sender?.role}
                        </span>
                    </div>
                )}
                <div className={`px-4 py-2 rounded-2xl text-sm leading-relaxed shadow-sm ${isMine
                        ? "bg-indigo-600 text-white rounded-br-sm"
                        : "bg-white text-gray-800 rounded-bl-sm border border-gray-100"
                    }`}>
                    {msg.content}
                </div>
                <span className="text-[10px] text-gray-400 mt-1 px-1">
                    {fmtTime(msg.createdAt)}
                </span>
            </div>
        </div>
    );
};

/* ─── MAIN PAGE ─────────────────────────────────── */
const Chat = () => {
    const { user } = useAuth();

    /* rooms: global always; team if user has one */
    const rooms = [
        { id: "global", label: "🌍 Global" },
        ...(user?.team
            ? [{ id: `team:${user.team?._id || user.team}`, label: "🏏 My Team" }]
            : []),
    ];

    const [activeRoom, setActiveRoom] = useState("global");
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(false);
    const [connected, setConnected] = useState(false);

    const socketRef = useRef(null);
    const bottomRef = useRef(null);
    const inputRef = useRef(null);

    /* ── scroll to latest message ─────────────────── */
    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    /* ── socket connection ────────────────────────── */
    useEffect(() => {
        const token = localStorage.getItem("token");
        if (!token || !user) return;

        const socket = io("http://localhost:5050", {
            auth: { token },
            transports: ["websocket"],
        });

        socket.on("connect", () => {
            setConnected(true);
            socket.emit("join_room", activeRoom);
        });

        socket.on("receive_message", (msg) => {
            setMessages((prev) => [...prev, msg]);
        });

        socket.on("disconnect", () => setConnected(false));
        socket.on("error", (err) => console.error("Socket error:", err.message));

        socketRef.current = socket;

        return () => {
            socket.disconnect();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user]);

    /* ── switch room ──────────────────────────────── */
    const switchRoom = useCallback(async (room) => {
        setActiveRoom(room);
        setMessages([]);
        setLoading(true);

        // tell server we're switching rooms
        socketRef.current?.emit("join_room", room);

        // fetch history
        try {
            const res = await api.get(`/messages?room=${room}`);
            setMessages(res.data?.data?.messages || []);
        } catch {
            setMessages([]);
        } finally {
            setLoading(false);
            inputRef.current?.focus();
        }
    }, []);

    /* ── load initial room on mount ───────────────── */
    useEffect(() => {
        if (user) switchRoom("global");
    }, [user, switchRoom]);

    /* ── send message ─────────────────────────────── */
    const sendMessage = useCallback(() => {
        const content = input.trim();
        if (!content || !socketRef.current?.connected) return;

        socketRef.current.emit("send_message", {
            room: activeRoom,
            content,
        });
        setInput("");
        inputRef.current?.focus();
    }, [input, activeRoom]);

    const handleKeyDown = (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    };

    /* ── render ───────────────────────────────────── */
    return (
        <Layout>
            <div className="flex flex-col h-[calc(100vh-5rem)] max-w-4xl mx-auto">

                {/* Header */}
                <div className="flex items-center justify-between mb-3">
                    <h1 className="text-2xl font-bold">💬 Conversations</h1>
                    <span className={`flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full ${connected
                            ? "bg-green-100 text-green-700"
                            : "bg-gray-100 text-gray-500"
                        }`}>
                        <span className={`w-2 h-2 rounded-full ${connected ? "bg-green-500 animate-pulse" : "bg-gray-400"}`} />
                        {connected ? "Live" : "Offline"}
                    </span>
                </div>

                {/* Room Tabs */}
                <div className="flex gap-2 mb-3">
                    {rooms.map((r) => (
                        <button
                            key={r.id}
                            onClick={() => switchRoom(r.id)}
                            className={`px-4 py-1.5 rounded-full text-sm font-semibold border transition ${activeRoom === r.id
                                    ? "bg-indigo-600 text-white border-indigo-600"
                                    : "bg-white text-gray-600 border-gray-300 hover:border-indigo-400"
                                }`}
                        >
                            {r.label}
                        </button>
                    ))}
                </div>

                {/* Message Area */}
                <div className="flex-1 bg-gray-50 rounded-2xl border border-gray-200 overflow-y-auto p-4 shadow-inner">
                    {loading ? (
                        <p className="text-center text-sm text-gray-400 mt-8">Loading messages…</p>
                    ) : messages.length === 0 ? (
                        <div className="text-center text-gray-400 mt-16">
                            <p className="text-4xl mb-2">💬</p>
                            <p className="text-sm font-medium">No messages yet. Say hi! 👋</p>
                        </div>
                    ) : (
                        messages.map((msg, i) => (
                            <MessageBubble
                                key={msg._id || i}
                                msg={msg}
                                currentUserId={user?._id}
                            />
                        ))
                    )}
                    <div ref={bottomRef} />
                </div>

                {/* Input Area */}
                <div className="mt-3 flex gap-2">
                    <textarea
                        ref={inputRef}
                        rows={1}
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder={`Message ${activeRoom === "global" ? "everyone" : "your team"}… (Enter to send)`}
                        className="flex-1 resize-none border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-indigo-400 outline-none shadow-sm"
                    />
                    <button
                        onClick={sendMessage}
                        disabled={!input.trim() || !connected}
                        className="px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm disabled:opacity-40 transition"
                    >
                        Send ↑
                    </button>
                </div>
                <p className="text-[10px] text-gray-400 text-center mt-1">
                    Press <kbd className="bg-gray-100 px-1 rounded">Enter</kbd> to send · <kbd className="bg-gray-100 px-1 rounded">Shift+Enter</kbd> for new line
                </p>
            </div>
        </Layout>
    );
};

export default Chat;
