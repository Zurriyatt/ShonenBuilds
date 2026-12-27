"use client";
import React, { useState } from "react";
import toast from "react-hot-toast";
import { MAX_MEMBERS, SquadRole, canManageRole, ROLE_POWER, SQUAD_ROLES } from "@/lib/types/squads";
import { useUser } from "@/lib/auth/UserProvider";

export function CreateSquadModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
    let user = useUser();
    const [nameStr, setNameStr] = useState("");
    const [tag, setTag] = useState("");
    const [loading, setLoading] = useState(false);

    if (!isOpen) return null;

    const handleCreate = async () => {
        if (!nameStr || !tag) {
            toast.error("Please fill in all fields");
            return;
        }
        setLoading(true);
        try {
            const res = await fetch("/api/squads/create", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ nameStr, tag }),
            });
            const data = await res.json();
            if (!data.success) {
                toast.error(data.message || "Failed to create squad");
                return;
            }
            toast.success("Squad created successfully!");
            setNameStr("");
            setTag("");
            onClose();
            user.refresh();
        } catch {
            toast.error("Network error");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div
                className="absolute inset-0 bg-black/70 backdrop-blur-md"
                onClick={!loading ? onClose : undefined}
            />
            <div
                className="relative z-10 w-full max-w-md rounded-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-300"
                style={{
                    background: "linear-gradient(180deg, var(--card) 0%, color-mix(in srgb, var(--background) 95%, transparent) 100%)",
                    border: "1px solid color-mix(in srgb, var(--primary) 30%, transparent)",
                    boxShadow: "0 0 40px color-mix(in srgb, var(--primary) 15%, transparent), inset 0 1px 0 rgba(255,255,255,0.05)",
                }}
            >
                <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-primary to-transparent opacity-50" />
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-48 bg-primary/10 rounded-full blur-3xl pointer-events-none" />

                <div className="relative p-6 sm:p-8">
                    <div className="flex flex-col items-center text-center gap-2 mb-8">
                        <div className="w-12 h-12 rounded-xl bg-primary/10 border border-primary/30 flex items-center justify-center text-2xl shadow-[0_0_15px_rgba(138,92,245,0.3)]">
                            ⚔️
                        </div>
                        <h2 className="font-display font-bold text-2xl tracking-wide text-foreground">
                            Forge a Squad
                        </h2>
                        <p className="text-[11px] font-body font-bold tracking-[0.2em] uppercase text-muted-foreground">
                            Assemble your team
                        </p>
                    </div>

                    <div className="flex flex-col gap-4">
                        <div className="flex flex-col gap-1.5">
                            <label className="text-[10px] font-body font-bold tracking-[0.2em] uppercase text-muted-foreground ml-1">
                                Squad Name
                            </label>
                            <input
                                type="text"
                                value={nameStr}
                                onChange={(e) => setNameStr(e.target.value)}
                                placeholder="e.g. Shadow Monarchs"
                                className="w-full bg-background/50 border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/30 focus:outline-none focus:border-primary/60 focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--primary)_15%,transparent)] transition-all"
                            />
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <label className="text-[10px] font-body font-bold tracking-[0.2em] uppercase text-muted-foreground ml-1">
                                Squad Tag
                            </label>
                            <input
                                type="text"
                                value={tag}
                                onChange={(e) => setTag(e.target.value)}
                                maxLength={3}
                                placeholder="e.g. NEN or #NEN"
                                className="w-full bg-background/50 border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/30 focus:outline-none focus:border-primary/60 focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--primary)_15%,transparent)] transition-all"
                            />
                        </div>
                    </div>

                    <div className="flex gap-3 mt-8">
                        <button
                            onClick={onClose}
                            disabled={loading}
                            className="flex-1 py-3 rounded-xl border border-border text-muted-foreground font-semibold text-xs tracking-wider uppercase hover:bg-secondary hover:text-foreground transition-all active:scale-[0.98] disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleCreate}
                            disabled={loading}
                            className="flex-1 py-3 rounded-xl font-bold text-xs tracking-wider uppercase text-white transition-all active:scale-[0.98] hover:brightness-110 disabled:opacity-50 flex items-center justify-center"
                            style={{
                                background: "linear-gradient(135deg, var(--primary) 0%, var(--accent) 100%)",
                                boxShadow: "0 0 20px color-mix(in srgb, var(--primary) 40%, transparent)",
                            }}
                        >
                            {loading ? (
                                <span className="block h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                            ) : (
                                "Create Squad"
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

export function ViewSquadModule({
    selectedSquad,
    setSelectedSquad,
    clientUserId,
    isManaging,
    onRefresh,
}: {
    selectedSquad: any;
    setSelectedSquad: React.Dispatch<React.SetStateAction<any | null>>;
    clientUserId: string;
    isManaging: boolean;
    onRefresh?: () => void;
}) {
    const [kickLoadingId, setKickLoadingId] = useState<string | null>(null);
    const [requesting, setRequesting] = useState(false);
    const [requestSent, setRequestSent] = useState(false);

    if (!selectedSquad) return null;

    const actor = selectedSquad.members?.find((m: any) => m.user_id === clientUserId);
    const actorRole: SquadRole | undefined = actor?.role;

    const canKick = (targetUserId: string, targetRole: SquadRole) => {
        if (!isManaging) return false;
        if (targetUserId === clientUserId) return false;
        if (targetRole === SQUAD_ROLES.LEADER) return false;
        if (!actorRole) return false;
        return canManageRole(actorRole, targetRole);
    };

    const handleKick = async (targetUserId: string) => {
        if (!window.confirm("Kick this member?")) return;
        setKickLoadingId(targetUserId);
        try {
            const res = await fetch("/api/squads/kick", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ squadId: selectedSquad.id, targetUserId }),
            });
            const data = await res.json();
            if (!data.success) {
                toast.error(data.message || "Kick failed");
                return;
            }
            toast.success(data.message || "Member kicked");
            setSelectedSquad((prev: any) =>
                prev
                    ? { ...prev, members: prev.members?.filter((m: any) => m.user_id !== targetUserId) }
                    : prev,
            );
            onRefresh?.();
        } catch {
            toast.error("Network error");
        } finally {
            setKickLoadingId(null);
        }
    };

    const handleRequestJoin = async () => {
        if (requesting || requestSent) return;
        setRequesting(true);
        try {
            const res = await fetch("/api/squads/request", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ squadId: selectedSquad.id }),
            });
            const data = await res.json();
            if (!data.success) {
                toast.error(data.message || "Failed to send request");
                return;
            }
            toast.success(data.message || "Request sent!");
            setRequestSent(true);
        } catch {
            toast.error("Network error");
        } finally {
            setRequesting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div
                className="absolute inset-0 bg-black/70 backdrop-blur-md"
                onClick={() => setSelectedSquad(null)}
            />
            <div className="relative z-10 w-full max-w-lg bg-card border border-border/50 rounded-2xl p-6 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                <div className="flex justify-between items-start mb-6 border-b border-border/40 pb-4">
                    <div>
                        <h2 className="text-2xl font-display font-bold text-foreground">
                            {selectedSquad.name}
                        </h2>
                        <p className="text-sm font-mono text-primary">[{selectedSquad.tag}]</p>
                    </div>
                    <button
                        onClick={() => setSelectedSquad(null)}
                        className="text-muted-foreground hover:text-foreground text-xl"
                    >
                        ✕
                    </button>
                </div>

                <div className="flex flex-col gap-2 max-h-[40vh] overflow-y-auto pr-2">
                    <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-2">
                        Member Roster
                    </p>
                    {selectedSquad.members?.map((member: any) => {
                        const kickable = canKick(member.user_id, member.role);
                        const isKicking = kickLoadingId === member.user_id;
                        const isMe = member.user_id === clientUserId;

                        return (
                            <div
                                key={member.id}
                                className="flex items-center justify-between p-3 rounded-xl bg-secondary/50 border border-border/50"
                            >
                                <div className="flex items-center gap-3 min-w-0">
                                    <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center font-bold text-primary shrink-0">
                                        {member.user?.username?.charAt(0).toUpperCase()}
                                    </div>
                                    <div className="flex flex-col min-w-0">
                                        <div className="flex items-center gap-2">
                                            <span className="font-bold text-sm text-foreground truncate">
                                                @{member.user?.username}
                                            </span>
                                            {isMe && (
                                                <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-primary/15 text-primary">
                                                    You
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                    <span className="text-[10px] font-bold px-2 py-1 rounded bg-card text-muted-foreground uppercase">
                                        {member.role}
                                    </span>
                                    {kickable && (
                                        <button
                                            onClick={() => handleKick(member.user_id)}
                                            disabled={isKicking}
                                            className="px-2 py-1 rounded-md bg-red-500/10 text-red-500 text-[10px] font-bold uppercase tracking-wider hover:bg-red-500/20 transition-all disabled:opacity-50 hover:cursor-pointer"
                                        >
                                            {isKicking ? "..." : "Kick"}
                                        </button>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>

                {!isManaging && (
                    <button
                        onClick={handleRequestJoin}
                        disabled={requesting || requestSent}
                        className="w-full mt-6 py-3 bg-primary text-primary-foreground font-bold rounded-xl transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed hover:cursor-pointer"
                    >
                        {requesting ? "Sending..." : requestSent ? "Request Sent ✓" : "Request to Join"}
                    </button>
                )}
            </div>
        </div>
    );
}
export function SquadRequestsModal({
    isOpen,
    onClose,
    requests,
    canManage,
    onRefresh,
}: {
    isOpen: boolean;
    onClose: () => void;
    requests: any[];
    canManage: boolean;
    onRefresh: () => void;
}) {
    const [loadingId, setLoadingId] = useState<string | null>(null);
    if (!isOpen) return null;

    const handleRespond = async (requestId: string, action: "accept" | "reject") => {
        setLoadingId(requestId);
        try {
            const res = await fetch("/api/squads/request/respond", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ requestId, action }),
            });
            const data = await res.json();
            if (!data.success) {
                toast.error(data.message || "Action failed");
                return;
            }
            toast.success(data.message || "Done");
            onRefresh();
        } catch {
            toast.error("Network error");
        } finally {
            setLoadingId(null);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/70 backdrop-blur-md" onClick={onClose} />
            <div className="relative z-10 w-full max-w-lg bg-card border border-border/50 rounded-2xl p-6 shadow-2xl">
                <div className="flex justify-between items-start mb-6 border-b border-border/40 pb-4">
                    <div>
                        <h2 className="text-2xl font-display font-bold text-foreground">Join Requests</h2>
                        <p className="text-xs text-muted-foreground mt-1">{requests?.length} pending</p>
                    </div>
                    <button
                        onClick={onClose}
                        className="text-muted-foreground hover:text-foreground text-xl"
                    >
                        ✕
                    </button>
                </div>

                {requests?.length === 0 ? (
                    <p className="text-center text-muted-foreground py-8">No pending requests</p>
                ) : (
                    <div className="flex flex-col gap-2 max-h-[50vh] overflow-y-auto pr-1">
                        {requests?.map((req: any) => (
                            <div
                                key={req.id}
                                className="flex items-center justify-between gap-3 p-3 rounded-xl bg-secondary/50 border border-border/50"
                            >
                                <div className="flex items-center gap-3 min-w-0 flex-1">
                                    <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center overflow-hidden shrink-0">
                                        {req.user?.avatar ? (
                                            <img
                                                src={req.user.avatar}
                                                className="w-full h-full object-cover"
                                                alt=""
                                            />
                                        ) : (
                                            <span className="font-bold text-sm text-primary">
                                                {req.user?.username?.charAt(0)?.toUpperCase()}
                                            </span>
                                        )}
                                    </div>
                                    <div className="min-w-0">
                                        <p className="font-bold text-sm text-foreground truncate">
                                            @{req.user?.username}
                                        </p>
                                        <p className="text-[10px] text-muted-foreground uppercase truncate">
                                            {req.user?.world} • {req.user?.path}
                                        </p>
                                    </div>
                                </div>

                                {canManage && (
                                    <div className="flex items-center gap-1.5 shrink-0">
                                        <button
                                            onClick={() => handleRespond(req.id, "accept")}
                                            disabled={loadingId === req.id}
                                            className="px-2.5 py-1.5 rounded-lg bg-primary text-primary-foreground text-[11px] font-bold hover:cursor-pointer disabled:opacity-50"
                                        >
                                            Accept
                                        </button>
                                        <button
                                            onClick={() => handleRespond(req.id, "reject")}
                                            disabled={loadingId === req.id}
                                            className="px-2.5 py-1.5 rounded-lg bg-secondary text-muted-foreground hover:text-foreground border border-border/50 text-[11px] font-bold hover:cursor-pointer disabled:opacity-50"
                                        >
                                            Reject
                                        </button>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
