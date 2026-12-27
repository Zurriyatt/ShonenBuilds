"use client";
import { useRouter } from "next/navigation";
import React, { useState, useEffect, useCallback } from "react";
import { SectionHeader } from "@/components/rootLayout/headers";
import toast from "react-hot-toast";
import { useUser } from "@/lib/auth/UserProvider";
import { CreateSquadModal, ViewSquadModule, SquadRequestsModal } from "@/components/SquadsComps/squadsComponent";
import { friendDataStructure } from "@/lib/types/friendsTypes";
import { pendingFriendDataStructure } from "../api/users/friends/pendingReqs/route";
import { MAX_MEMBERS, canManageRole, SQUAD_ROLES } from "@/lib/types/squads";
import { IoIosInformationCircleOutline } from "react-icons/io";

export default function Squads() {
    const router = useRouter();
    const [activeId, setActiveId] = useState(1);
    const [pcView, setPcView] = useState(false);
    const [friendQuery, setFriendQuery] = useState("");
    const [friendReqLoading, setFriendReqLoading] = useState(false);
    const [friends, setFriends] = useState<friendDataStructure[] | null>(null);
    const [pendingReqs, setPendingReqs] = useState<pendingFriendDataStructure[] | null>(null);
    const [friendListLoading, setFriendListLoading] = useState<boolean>(false);
    const [squadsCreationState, setSquadsCreationState] = useState(false);
    const [sqaudQuery, setSquadQuery] = useState("");
    const [page, setPage] = useState<number>(0);
    const [pageLoading, setPageLoading] = useState(false);
    const [queryResults, setQueryResults] = useState<any[]>([]);
    const [selectedSquad, setSelectedSquad] = useState<any | null>(null);
    const [searchLoading, setSearchLoading] = useState(false);
    const [showAllFriends, setShowAllFriends] = useState(true);
    const [noMorePages, setNoMorePages] = useState(false);
    const [mySquadData, setMySquadData] = useState<any>(null);
    const [squadLoading, setSquadLoading] = useState(false);
    const [type, setType] = useState("input");
    const [showRequestsModal, setShowRequestsModal] = useState(false);
    const [removing, setRemoving] = useState(false);
    const [infoView, setInfoView] = useState(false);
    const USER = useUser();
    const clientUserId = USER.user?.userId;
    const mySquadId = USER.user?.yourSquad;

    const handleCurrentFriends = async () => {
        try {
            const req = await fetch("/api/users/friends", { method: "GET" });
            const res = await req.json();
            if (!res.success || !res.data) {
                toast.error("Friend list not available!");
                return;
            }
            setFriends(res.data);
        } catch {
            toast.error("Friend list not available!");
        }
    };

    const handlePendingReqs = async () => {
        try {
            const req = await fetch("/api/users/friends/pendingReqs", { method: "GET" });
            const res = await req.json();
            if (!res.success || !res.data) {
                toast.error("Pending requests not available!");
                return;
            }
            setPendingReqs(res.data);
        } catch {
            toast.error("Pending requests not available!");
        }
    };

    const loadAll = async () => {
        setFriendListLoading(true);
        try {
            await Promise.all([handleCurrentFriends(), handlePendingReqs()]);
        } finally {
            setFriendListLoading(false);
        }
    };
    const handleUnFriend = async (friendId: string) => {
        try {
            setRemoving(true);
            const res = await fetch("/api/users/friends/unFriend", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ targetId: friendId }),
            });

            const data = await res.json();

            if (!res.ok || !data.success) {
                toast.error(data.message || "Failed to remove friend");
                return;
            }
            await loadAll();
            setRemoving(false);
            toast.success(data.message || "Connection Removed");
            // Optional: filter friendId out of your local friends state here
        } catch (err) {
            console.error("Error removing friend:", err);
            setRemoving(false);
            toast.error("Something went wrong. Please try again.");
        }
    };

    const btnSections = [
        { name: "Your Squad", id: 1 },
        { name: "Search Squads", id: 2 },
        { name: "Your Friends", id: 3 },
    ];

    const fetchSquadDetails = useCallback(async () => {
        if (!mySquadId) {
            setMySquadData(null);
            return;
        }
        setSquadLoading(true);
        try {
            const res = await fetch("/api/squads/my", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ squadId: mySquadId }),
            });
            const data = await res.json();
            if (data.success) {
                setMySquadData(data.data);
                setSelectedSquad((prev: any) => (prev && prev.id === data.data.id ? data.data : prev));
            } else {
                toast.error(data.message || "Failed to load squad");
            }
        } catch {
            toast.error("Network error loading squad");
        } finally {
            setSquadLoading(false);
        }
    }, [mySquadId]);

    useEffect(() => {
        if (USER.loading) return;
        fetchSquadDetails();
    }, [USER.loading, fetchSquadDetails]);

    useEffect(() => {
        const handleResize = () => {
            setPcView(window.innerWidth > 1023);
        };
        handleResize();
        window.addEventListener("resize", handleResize);
        loadAll();
        return () => window.removeEventListener("resize", handleResize);
    }, []);

    const handleQuerySubmit = async (controller?: AbortController) => {
        setSearchLoading(true);
        try {
            const res = await fetch(
                `/api/squads/search/?q=${encodeURIComponent(sqaudQuery)}&p=${encodeURIComponent(page)}`,
                {
                    method: "GET",
                    signal: controller?.signal,
                },
            );
            const data = await res.json();
            if (data.success) {
                setQueryResults((prev) => (page === 0 ? data.data : [...prev, ...data.data]));
                if (data.data.length < 20) {
                    setNoMorePages(true);
                }
            }
        } catch (err) {
            const errorr = err instanceof Error ? err : { name: "Unknown Server Error!" };
            if (errorr.name !== "AbortError") console.error(errorr);
        } finally {
            setSearchLoading(false);
        }
    };

    useEffect(() => {
        if (sqaudQuery.length < 3) {
            setQueryResults([]);
            return;
        }
        let timer = 0;
        if (type == "input") {
            timer = 1000;
        } else {
            setPageLoading(true);
        }
        const controller = new AbortController();
        let timeout = setTimeout(async () => {
            await handleQuerySubmit(controller);
            setPageLoading(false);
        }, timer);

        return () => {
            type == "input" && clearTimeout(timeout);
            controller.abort();
        };
    }, [sqaudQuery, page]);

    const handleRespond = async (reqItem: pendingFriendDataStructure, action: "accept" | "reject") => {
        try {
            const res = await fetch("/api/users/friends/respond", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    targetUserId: reqItem.userId,
                    action,
                }),
            });
            const data = await res.json();
            if (!data.success) {
                toast.error(data.message || "Action failed");
                return;
            }
            setPendingReqs((prev) => (prev ? prev.filter((item) => item.userId !== reqItem.userId) : []));
            if (action === "accept") {
                setFriends((prev) => [
                    ...(prev ?? []),
                    {
                        userId: reqItem.userId,
                        username: reqItem.username,
                        name: reqItem.name,
                        avatar: reqItem.avatar,
                        world: reqItem.world,
                        path: reqItem.path,
                    },
                ]);
            }
            toast.success(data.message);
            await loadAll();
        } catch {
            toast.error("Something went wrong");
        }
    };

    const myMembership = mySquadData?.members?.find((m: any) => m.user_id === clientUserId);
    const canManageSquad = myMembership?.role ? canManageRole(myMembership.role, SQUAD_ROLES.MEMBER) : false;
    const isLeader = myMembership?.role === SQUAD_ROLES.LEADER;
    const pendingRequestCount = mySquadData?.SquadRequests?.length ?? 0;

    const handleLeaveSquad = async () => {
        if (!mySquadId) return;

        const confirmMsg = isLeader
            ? "You are the leader. Leaving will DISBAND the entire squad — all members will be removed. Continue?"
            : "Are you sure you want to leave the squad?";
        if (!window.confirm(confirmMsg)) return;

        try {
            const res = await fetch("/api/squads/leave", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ squadId: mySquadId }),
            });
            const data = await res.json();
            if (!data.success) {
                toast.error(data.message || "Failed to leave");
                return;
            }
            toast.success(data.message);
            // Refresh user → yourSquad becomes null → effect refetches → "not in any squad"
            await USER.refresh();
        } catch {
            toast.error("Network error");
        }
    };
    return (
        <>
            <div
                className="sticky top-0 z-20 flex items-center justify-between px-4 lg:px-8 overflow-y-hidden"
                style={{
                    height: 52,
                    background: "color-mix(in srgb, var(--background) 92%, transparent)",
                    backdropFilter: "blur(16px)",
                    borderBottom: "1px solid var(--border)",
                }}
            >
                <button
                    onClick={() => router.back()}
                    className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors active:scale-95"
                >
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                        <path
                            d="M10 3L5 8l5 5"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    </svg>
                    <span className="text-[12px] font-body">Back</span>
                </button>

                <span className="font-display font-bold text-[13px] lg:text-[14px] tracking-[0.12em] lg:tracking-[0.2em] text-foreground/70 uppercase">
                    Squads
                </span>
                <div className = "flex justify-center items-center gap-2">
                {canManageSquad ? (
                    <button
                        onClick={() => setShowRequestsModal(true)}
                        className="relative w-8 h-8 flex items-center justify-center text-foreground/70 hover:text-foreground transition-colors hover:cursor-pointer"
                        aria-label="Join requests"
                    >
                        <svg
                            width="18"
                            height="18"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                        </svg>
                        {pendingRequestCount > 0 && (
                            <span className="absolute -top-0.5 -right-0.5 bg-primary text-primary-foreground text-[9px] font-bold rounded-full min-w-[16px] h-4 flex items-center justify-center px-1">
                                {pendingRequestCount > 99 ? "99+" : pendingRequestCount}
                            </span>
                        )}
                    </button>
                ) : (
                    <div className="w-8 h-8" />
                )}
                <IoIosInformationCircleOutline onClick={() => setInfoView(true)} />
                    </div>
            </div>
            {infoView && (
                <div className="fixed top-4 left-1/2 z-50 flex w-[92%] max-w-xl -translate-x-1/2 items-center justify-between gap-4 rounded-xl bg-primary px-4 py-3 text-sm text-primary-foreground shadow-lg">
                    <p className="leading-relaxed">
                        Our architecture is built to scale, and new features roll out on demand. Need a specific
                        feature?{" "}
                        <a href="/contact" className="font-semibold underline underline-offset-4 hover:opacity-80">
                            Contact us
                        </a>
                        .
                    </p>

                    <button
                        type="button"
                        onClick={() => setInfoView(false)}
                        aria-label="Close notice"
                        className="shrink-0 cursor-pointer rounded-lg p-1 text-primary-foreground/80 transition-colors hover:bg-primary-foreground/15 hover:text-primary-foreground"
                    >
                        ✕
                    </button>
                </div>
            )}

            <div className="Squad flex lg:flex-row flex-col lg:px-12 lg:py-8 sm:p-6 p-2 gap-8">
                <aside className="flex flex-col gap-4">
                    <SectionHeader
                        icon="⚑"
                        eyebrow="Competitive Squads and friends"
                        badgeText="Global"
                        title="Squads"
                        subtitle="Rise through the ranks with your team and friends."
                        className="items-start justify-start"
                    />
                    {pcView && (
                        <nav
                            className="flex flex-col gap-0.5 rounded-[18px] p-2"
                            style={{ background: "var(--card)", border: "1px solid var(--border)" }}
                        >
                            <span className="px-3 pt-2 pb-2 text-[9px] font-body font-bold tracking-[0.24em] uppercase text-muted-foreground/60">
                                Options
                            </span>
                            {btnSections.map((s) => (
                                <button
                                    key={s.id}
                                    type="button"
                                    onClick={() => setActiveId(s.id)}
                                    className={`relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-all hover:cursor-pointer hover:bg-secondary/50 ${activeId == s.id && "border-l-5 border-primary bg-primary/8"}`}
                                >
                                    <span className="font-body text-[13px] font-semibold text-foreground/70">
                                        {s.name}
                                    </span>
                                </button>
                            ))}
                        </nav>
                    )}
                </aside>

                <section className="flex flex-col flex-1">
                    {!pcView && (
                        <div className="flex items-center gap-3 mb-7">
                            {btnSections.map((each: any) => (
                                <nav
                                    key={each.id}
                                    onClick={() => setActiveId(each?.id)}
                                    className={`font-PowerInter font-medium text-sm text-foreground/30 hover:text-primary/80 border-[1.5px] border-foreground/20 hover:border-primary/50 hover:bg-primary/15 bg-primary/5 p-2 rounded-xl hover:cursor-pointer transition-all duration-150 ease-initial ${activeId == each.id && "border-primary/50 bg-primary/15 text-primary/80"}`}
                                >
                                    {each.name}
                                </nav>
                            ))}
                        </div>
                    )}

                    {/* 1. YOUR SQUAD */}
                    {activeId == 1 && (
                        <div className="rounded-2xl border border-border/50 bg-card/40 px-4 sm:px-6 py-5 sm:py-6 overflow-hidden h-fit min-h-50 w-full flex flex-col gap-6">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/40 pb-5">
                                <div className="flex flex-col gap-1">
                                    <h2 className="font-display text-lg sm:text-xl font-bold tracking-wide text-foreground">
                                        Your Squad
                                    </h2>
                                    <p className="text-xs sm:text-sm text-muted-foreground">
                                        Team up with allies to climb the global leaderboard and unlock squad rewards.
                                    </p>
                                </div>
                                {!mySquadId && (
                                    <button
                                        type="button"
                                        onClick={() => setSquadsCreationState(true)}
                                        className="shrink-0 rounded-xl bg-primary px-4 py-2 text-xs sm:text-sm font-semibold text-primary-foreground transition-all hover:opacity-90 hover:cursor-pointer"
                                    >
                                        + Create Squad
                                    </button>
                                )}
                            </div>

                            {squadLoading ? (
                                <div className="flex flex-col flex-1 items-center justify-center gap-2 py-8">
                                    <span className="block h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                                    <p className="text-foreground/80 text-sm">Loading squad roster...</p>
                                </div>
                            ) : mySquadId && mySquadData ? (
                                <div className="flex flex-col gap-4">
                                    <div className="flex sm:flex-row items-center justify-center sm:justify-between bg-primary/5 border border-primary/20 rounded-xl p-4 flex-col">
                                        <div className="flex items-center justify-center gap-2">
                                            <h3 className="font-display font-bold text-xl text-primary">
                                                {mySquadData.name}
                                            </h3>
                                            •
                                            <p className="text-sm font-mono text-muted-foreground">
                                                [{mySquadData.tag}]
                                            </p>
                                        </div>
                                        <div className="text-right flex items-center justify-center gap-1">
                                            <p className="sm:text-[10px] text-[8px] uppercase tracking-widest text-foreground/70">
                                                Members :
                                            </p>
                                            <p className="sm:text-[15px] text-[10px] font-display font-medium text-foreground/70">
                                                {mySquadData.members?.length ?? 0} / {MAX_MEMBERS}
                                            </p>
                                        </div>
                                        <div className="flex flex-col sm:flex-row gap-2 mt-4 sm:mt-0">
                                            <button
                                                onClick={() => setSelectedSquad(mySquadData)}
                                                className="sm:px-4 px-2 py-2 bg-secondary border border-border rounded-lg sm:text-sm text-[14px] font-bold hover:bg-secondary/80 transition-all hover:cursor-pointer"
                                            >
                                                ⚙️ Manage Squad
                                            </button>
                                            <button
                                                onClick={handleLeaveSquad}
                                                className="px-4 py-2 bg-red-500/10 border border-red-500/30 rounded-lg sm:text-sm text-[14px] font-bold text-red-500 hover:bg-red-500/20 transition-all hover:cursor-pointer"
                                            >
                                                {isLeader ? "Disband Squad" : "Leave Squad"}
                                            </button>
                                        </div>
                                    </div>

                                    <div className="flex flex-col gap-2 max-h-[40vh] overflow-y-auto pr-1">
                                        {mySquadData.members?.map((member: any) => (
                                            <div
                                                key={member.id}
                                                className="flex items-center justify-between p-3 rounded-xl bg-card border border-border/50"
                                            >
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center overflow-hidden border border-border/50">
                                                        {member.user?.avatar ? (
                                                            <img
                                                                src={member.user.avatar}
                                                                className="w-full h-full object-cover"
                                                                alt="avatar"
                                                            />
                                                        ) : (
                                                            <span className="font-bold text-sm">
                                                                {member.user?.name?.charAt(0)}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div>
                                                        <p className="font-bold text-sm text-foreground">
                                                            @{member.user?.username}
                                                        </p>
                                                        <p className="text-[10px] text-muted-foreground uppercase">
                                                            {member.user?.world} • {member.user?.path}
                                                        </p>
                                                    </div>
                                                </div>
                                                <span className="text-[10px] font-bold px-2 py-1 rounded-md uppercase border bg-secondary text-primary border-primary/20">
                                                    {member.role}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ) : (
                                <div className="flex flex-col flex-1 items-center justify-center gap-3 py-8 text-center">
                                    <p className="text-foreground/80 font-medium">You are not in any squad</p>
                                    <p className="text-xs text-muted-foreground max-w-sm">
                                        Create your own guild to lead the ranks or browse existing squads looking for
                                        new members.
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => setActiveId(2)}
                                        className="mt-1 rounded-xl border border-border bg-secondary/40 px-4 py-2 text-xs font-semibold text-foreground transition-all hover:bg-secondary hover:cursor-pointer"
                                    >
                                        Browse Open Squads
                                    </button>
                                </div>
                            )}
                        </div>
                    )}

                    {/* 2. SEARCH SQUADS */}
                    {activeId == 2 && (
                        <div className="rounded-2xl border border-border/50 bg-card/40 px-4 sm:px-6 py-5 sm:py-6 overflow-hidden h-fit min-h-50 w-full flex flex-col gap-6">
                            <div className="flex flex-col gap-1 border-b border-border/40 pb-5">
                                <h2 className="font-display text-lg sm:text-xl font-bold tracking-wide text-foreground">
                                    Search Squads
                                </h2>
                                <p className="text-xs sm:text-sm text-muted-foreground">
                                    Discover active guilds by name, tag, or rank requirement and request to join.
                                </p>
                            </div>
                            <div className="flex flex-col sm:flex-row gap-3">
                                <input
                                    type="text"
                                    value={sqaudQuery}
                                    onChange={(e) => {
                                        let val = e.target.value;
                                        setSquadQuery(val);
                                        setNoMorePages(false);
                                        setPage(0);
                                        setType("input");
                                    }}
                                    maxLength={15}
                                    placeholder="Search by squad name or tag (e.g. #NEN)..."
                                    className="flex-1 rounded-xl border border-border/60 bg-background/60 px-3.5 py-2 text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none"
                                />
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        className="rounded-xl border border-primary/40 bg-primary/15 px-3 py-2 text-xs font-semibold text-primary hover:cursor-pointer"
                                    >
                                        All
                                    </button>
                                    <button
                                        type="button"
                                        className="rounded-xl border border-border/60 bg-background/40 px-3 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground hover:cursor-pointer"
                                    >
                                        Open to Join
                                    </button>
                                </div>
                            </div>
                            {queryResults.length == 0 ? (
                                <div className="flex flex-col flex-1 items-center justify-center gap-1 py-8 text-center">
                                    <p className="text-foreground/80 font-medium">No squads listed yet</p>
                                    <p className="text-xs text-muted-foreground">
                                        Search results and recommended guilds will appear here.
                                    </p>
                                </div>
                            ) : (
                                <div className="flex flex-col gap-3">
                                    {queryResults?.map((squad: any) => (
                                        <div
                                            key={squad.id}
                                            onClick={() => setSelectedSquad(squad)}
                                            className="flex items-center justify-between p-4 bg-card border border-border/50 rounded-xl hover:border-primary/50 cursor-pointer transition-all"
                                        >
                                            <div className="flex items-center gap-4">
                                                <div className="w-12 h-12 rounded-xl bg-primary/10 border border-primary/30 flex items-center justify-center font-display font-bold text-primary">
                                                    {squad.tag}
                                                </div>
                                                <div className="flex flex-col">
                                                    <span className="font-bold text-foreground">{squad.name}</span>
                                                    <span className="text-xs text-muted-foreground">
                                                        {squad?.members?.length} / {MAX_MEMBERS} Members
                                                    </span>
                                                </div>
                                            </div>
                                            <div className="text-primary text-sm font-bold">View →</div>
                                        </div>
                                    ))}
                                    {noMorePages ? (
                                        <p className="self-center text-sm font-thin mt-2">No Further Squads Found</p>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setPage((p) => p + 1);
                                                setType("pagination");
                                            }}
                                            disabled={pageLoading}
                                            className="rounded-xl border border-border/60 bg-background/40 px-3 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground hover:cursor-pointer flex items-center justify-center"
                                        >
                                            {pageLoading ? (
                                                <span className="flex h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                                            ) : (
                                                "Load More"
                                            )}
                                        </button>
                                    )}
                                </div>
                            )}
                        </div>
                    )}

                    {/* 3. YOUR FRIENDS */}
                    {activeId == 3 && (
                        <div className="rounded-2xl border border-border/50 bg-card/40 px-4 sm:px-6 py-5 sm:py-6 overflow-y-hidden h-fit min-h-50 w-full flex flex-col gap-4">
                            <div className="flex flex-col gap-1 border-b border-border/40 pb-5">
                                <h2 className="font-display text-lg sm:text-xl font-bold tracking-wide text-foreground">
                                    Your Friends
                                </h2>
                                <p className="text-xs sm:text-sm text-muted-foreground">
                                    Manage your friend list, check player activity, and invite allies to your squad.
                                </p>
                            </div>

                            <div className="flex flex-col sm:flex-row gap-3">
                                <input
                                    value={friendQuery}
                                    onChange={(e) => setFriendQuery(e.target.value)}
                                    type="text"
                                    placeholder="Add friend by username"
                                    className="flex-1 rounded-xl border border-border/60 bg-background/60 px-3.5 py-2 text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none"
                                />
                                <button
                                    type="button"
                                    onClick={() => {
                                        (async function execute() {
                                            setFriendReqLoading(true);
                                            const req = await fetch("/api/users/friends/search", {
                                                method: "POST",
                                                headers: { "Content-Type": "application/json" },
                                                body: JSON.stringify({ username: friendQuery }),
                                            });
                                            const res = await req.json();
                                            if (!res.success) {
                                                toast.error(res.message);
                                                setFriendReqLoading(false);
                                                return;
                                            }
                                            toast.success(res.message);
                                            setFriendReqLoading(false);
                                            await loadAll();
                                        })();
                                    }}
                                    disabled={friendReqLoading}
                                    className={`shrink-0 rounded-xl bg-primary px-4 py-2 text-xs sm:text-sm font-semibold text-primary-foreground transition-all hover:opacity-90 hover:cursor-pointer ${friendReqLoading && "bg-primary/30 animate-pulse"}`}
                                >
                                    Send Request
                                </button>
                            </div>

                            <div className="flex items-center gap-4 border-b border-border/30 pb-2 text-xs font-semibold">
                                <button
                                    type="button"
                                    onClick={() => setShowAllFriends(true)}
                                    className={`pb-2 -mb-2.5 hover:cursor-pointer ${showAllFriends ? "text-foreground border-b-2 border-primary" : "text-muted-foreground hover:text-foreground"}`}
                                >
                                    {friendListLoading ? (
                                        <span className="block h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                                    ) : (
                                        `All Friends (${friends != null ? friends.length : 0})`
                                    )}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setShowAllFriends(false)}
                                    className={`pb-2 -mb-2.5 hover:cursor-pointer ${!showAllFriends ? "text-foreground border-b-2 border-primary" : "text-muted-foreground hover:text-foreground"}`}
                                >
                                    {friendListLoading ? (
                                        <span className="block h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                                    ) : (
                                        `Pending Requests (${pendingReqs != null ? pendingReqs.length : 0})`
                                    )}
                                </button>
                            </div>

                            {showAllFriends ? (
                                friends && friends.length > 0 ? (
                                    <div className="flex flex-col gap-2 max-h-[27vh] overflow-y-auto">
                                        {friends.map((friend) => (
                                            <div
                                                key={friend.userId}
                                                className="flex items-center justify-between gap-3 p-3 rounded-xl bg-card border border-border/50"
                                            >
                                                <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1">
                                                    <div className="relative flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-xl shrink-0 border bg-secondary border-border/50 overflow-hidden">
                                                        {friend.avatar ? (
                                                            <img
                                                                src={friend.avatar}
                                                                alt={friend.name}
                                                                className="w-full h-full object-cover"
                                                            />
                                                        ) : (
                                                            <span className="font-display font-bold text-sm text-foreground/80">
                                                                {friend.name.charAt(0).toUpperCase()}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="flex flex-col min-w-0 gap-1">
                                                        <div className="flex items-center gap-2 min-w-0">
                                                            <span className="font-display font-bold text-[13px] sm:text-sm truncate text-foreground">
                                                                {friend.name}
                                                            </span>
                                                            <span className="text-[10px] text-muted-foreground truncate">
                                                                @{friend.username}
                                                            </span>
                                                        </div>
                                                        <div className="flex items-center gap-2 min-w-0">
                                                            <span className="text-[9px] uppercase font-bold tracking-wide text-primary truncate">
                                                                {friend.path}
                                                            </span>
                                                            <span className="text-[8px] text-muted-foreground">•</span>
                                                            <span className="text-[9px] uppercase font-bold tracking-widest text-muted-foreground truncate">
                                                                {friend.world} world
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>
                                                <button
                                                    onClick={() => handleUnFriend(friend.userId)}
                                                    disabled={removing}
                                                    className="px-2 py-1 rounded-md bg-red-500/10 text-red-500 text-[10px] font-bold uppercase tracking-wider hover:bg-red-500/20 transition-all disabled:opacity-50 hover:cursor-pointer "
                                                >
                                                    {removing ? "..." : "Un Friend"}
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="flex flex-col flex-1 items-center justify-center gap-1 py-8 text-center">
                                        <p className="text-foreground/80 font-medium">You have no friends yet...</p>
                                        <p className="text-xs text-muted-foreground">
                                            Enter a player&apos;s username above to send a friend request.
                                        </p>
                                    </div>
                                )
                            ) : pendingReqs && pendingReqs.length > 0 ? (
                                <div className="flex flex-col gap-2 max-h-[27vh]">
                                    {pendingReqs.map((req) => {
                                        const isIncoming = req.requestedBy !== clientUserId;
                                        return (
                                            <div
                                                key={req.connectionId}
                                                className="flex items-center justify-between gap-3 p-3 rounded-xl bg-card border border-border/50"
                                            >
                                                <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1">
                                                    <div className="relative flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-xl shrink-0 border bg-secondary border-border/50 overflow-hidden">
                                                        {req.avatar ? (
                                                            <img
                                                                src={req.avatar}
                                                                alt={req.name}
                                                                className="w-full h-full object-cover"
                                                            />
                                                        ) : (
                                                            <span className="font-display font-bold text-sm text-foreground/80">
                                                                {req.name.charAt(0).toUpperCase()}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="flex flex-col min-w-0 gap-1">
                                                        <div className="flex items-center gap-2 min-w-0">
                                                            <span className="font-display font-bold text-[13px] sm:text-sm truncate text-foreground">
                                                                {req.name}
                                                            </span>
                                                            <span className="text-[10px] text-muted-foreground truncate">
                                                                @{req.username}
                                                            </span>
                                                        </div>
                                                        <div className="flex items-center gap-2 min-w-0">
                                                            <span className="text-[9px] uppercase font-bold tracking-wide text-primary truncate">
                                                                {req.path}
                                                            </span>
                                                            <span className="text-[8px] text-muted-foreground">•</span>
                                                            <span className="text-[9px] uppercase font-bold tracking-widest text-muted-foreground truncate">
                                                                {req.world} world
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-1.5 shrink-0">
                                                    {isIncoming ? (
                                                        <>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleRespond(req, "accept")}
                                                                className="px-2.5 py-1.5 rounded-lg bg-primary text-primary-foreground text-[11px] font-bold hover:cursor-pointer"
                                                            >
                                                                Accept
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleRespond(req, "reject")}
                                                                className="px-2.5 py-1.5 rounded-lg bg-secondary text-muted-foreground hover:text-foreground border border-border/50 text-[11px] font-bold hover:cursor-pointer"
                                                            >
                                                                Reject
                                                            </button>
                                                        </>
                                                    ) : (
                                                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-md bg-secondary text-muted-foreground border border-border/50">
                                                            Sent
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : (
                                <div className="flex flex-col flex-1 items-center justify-center gap-1 py-8 text-center">
                                    <p className="text-foreground/80 font-medium">No pending requests...</p>
                                    <p className="text-xs text-muted-foreground">
                                        Incoming and outgoing friend requests will appear here.
                                    </p>
                                </div>
                            )}
                        </div>
                    )}
                </section>

                <CreateSquadModal isOpen={squadsCreationState} onClose={() => setSquadsCreationState(false)} />
                {selectedSquad && (
                    <ViewSquadModule
                        selectedSquad={selectedSquad}
                        setSelectedSquad={setSelectedSquad}
                        clientUserId={clientUserId as string}
                        isManaging={selectedSquad.id === mySquadId}
                        onRefresh={fetchSquadDetails}
                    />
                )}
                {showRequestsModal && mySquadData?.SquadRequests && (
                    <SquadRequestsModal
                        isOpen={showRequestsModal}
                        onClose={() => setShowRequestsModal(false)}
                        requests={mySquadData.SquadRequests}
                        canManage={canManageSquad}
                        onRefresh={fetchSquadDetails}
                    />
                )}
            </div>
        </>
    );
}
