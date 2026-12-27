import { NextRequest } from "next/server";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import { db } from "@/prisma/db";
import { authToken } from "@/app/api/auth/login/route";
import { computeUserPower } from "../user/power";
import { updateStreak } from "../user/streak";
import { Settings, resolveSettings } from "../user/defaultSettings";
import { getLevelFromXp, getTierFromLevel } from "@/lib/world/MPS";
const JWT_SECRET = process.env.JWT_SECRET as string;
if (!JWT_SECRET) {
    throw new Error("JWT_SECRET is missing from environment variables");
}

export interface User {
    userId: string;
    email: string;
    name: string;
    username: string;
    goal: string;
    why: string;
    world: string;
    path: string;
    // Progression
    xp: number;
    level: number;
    tier: number;
    powerLevel: number;
    currentStreak: number;
    todayPower: number;
    longestStreak: number;
    totalWorkouts: number;
    sessionId: string;
    // Milestone (transient — only set on the day a milestone is hit)
    milestoneHit: number | null;
    milestoneBonus: number;
    streakAdvanced?: boolean;
    createdAt: string;
    settings: Settings; // cant be null, only null if not user then if not user we jsut exit before calling settings
    avatar: string | null;
    yourSquad: string | null;
}

export async function authVerify({ req, skipStreak = true }: { req: NextRequest; skipStreak?: boolean }) {
    try {
        const cookieStore = await cookies();
        const cookieToken = cookieStore.get("authToken");
        if (!cookieToken) return { success: false, data: null };

        let Token: authToken;
        try {
            Token = jwt.verify(cookieToken.value, JWT_SECRET) as authToken;
        } catch {
            return { success: false, data: null, error: "Invalid token" };
        }

        if (!Token) {
            return { success: false, data: null, error: "You are not logged in!" };
        }

        // 1. User must exist
        const user = await db.orm.public.User.where({ id: Token.userId })
            .include("settings")
            .include("squadMembership")
            .include("xp")
            .first();

        if (!user) {
            return { success: false, data: null, error: "You are not logged in!" };
        }

        // 2. Session must exist
        const session = await db.orm.public.Session.where({ id: Token.sessionId }).first();
        if (!session) {
            return { success: false, data: null, error: "You are not logged in!" };
        }

        // 3. Session must not be expired
        if (session.expiresAt.epochMilliseconds <= Date.now()) {
            await db.orm.public.Session.where({ id: session.id }).delete();
            return { success: false, data: null, error: "Login expired!" };
        }
        const settingsRow = user.settings ? user.settings : null;
        const settings = resolveSettings(settingsRow?.settings);

        /* ═══════════════════════════════════════════════════════
            FAST PATH — skipStreak = true
            No streak work, no timezone, no cache, no power.
            Just: who is this user, and what's their XP level.
            Used by /api/skills/mine and /api/skills/log.
            ═══════════════════════════════════════════════════════ */
        if (skipStreak) {
            const xpRow = user.xp ? user.xp : null;
            const totalXp = xpRow?.totalXp ?? 0;
            const level = getLevelFromXp(totalXp);
            const tier = getTierFromLevel(level);

            return {
                success: true,
                data: {
                    userId: user.id,
                    email: user.email,
                    sessionId: session.id,
                    name: user.name,
                    username: user.username,
                    goal: user.goal,
                    why: user.why,
                    world: user.world,
                    path: user.path,
                    xp: totalXp,
                    level,
                    tier,
                    todayPower: xpRow?.todayPower ?? 0,
                    // Streak fields — zeros, not read from DB
                    currentStreak: 0,
                    longestStreak: 0,
                    streakAdvanced: false,
                    milestoneHit: null,
                    milestoneBonus: 0,
                    powerLevel: 0,
                    totalWorkouts: 0,
                    createdAt: user.createdAt.toString(),
                    settings: settings,
                    avatar: user.avatar,
                    yourSquad: user.squadMembership?.squad_id ?? null,
                },
            };
        }

        /* ═══════════════════════════════════════════════════════
            FULL PATH — skipStreak = false (only /api/auth/verify)
            Streak update runs. Power computed. Everything returned.
            ═══════════════════════════════════════════════════════ */

        // 4. Streak update (cached — cheap on repeat calls same day)
        const timezone = req.headers.get("x-user-timezone");
        const streak = await updateStreak(user.id, timezone);

        // 5. UserXP — single source of truth
        const xpRow = user.xp;
        const totalXp = xpRow?.totalXp ?? 0;

        // 6. Derive level / tier / power
        const level = getLevelFromXp(totalXp);
        const tier = getTierFromLevel(level);
        const powerLevel = await computeUserPower(user.id);

        return {
            success: true,
            data: {
                userId: user.id,
                email: user.email,
                sessionId: session.id,
                name: user.name,
                username: user.username,
                goal: user.goal,
                why: user.why,
                world: user.world,
                path: user.path,
                xp: totalXp,
                level,
                tier,
                todayPower: xpRow?.todayPower ?? 0,
                powerLevel,
                currentStreak: streak.currentStreak,
                longestStreak: streak.longestStreak,
                streakAdvanced: streak.isNewDay,
                milestoneHit: streak.milestoneHit,
                milestoneBonus: streak.milestoneBonus,
                totalWorkouts: 0,
                createdAt: user.createdAt.toString(),
                settings: settings,
                avatar: user.avatar ?? null,
                yourSquad: user.squadMembership?.squad_id ?? null,
            },
        };
    } catch (err) {
        console.error("VERIFY ERROR:", err);
        console.error("STACK:", (err as Error).stack);
        return {
            success: false,
            data: null,
            error: err instanceof Error ? err.message : "Server Error!",
        };
    }
}
