import { NextRequest, NextResponse } from "next/server";
import { authVerify } from "@/lib/auth/verify";
import { db } from "@/prisma/db";
import { canManageRole, SQUAD_ROLES } from "@/lib/types/squads";

export async function POST(req: NextRequest) {
    try {
        const verify = await authVerify({ req, skipStreak: true });
        if (!verify.success || !verify.data?.userId) {
            return NextResponse.json({ success: false, message: "Not Authorized!" }, { status: 401 });
        }
        const clientUserId = verify.data.userId;

        const { squadId, targetUserId } = await req.json();
        if (!squadId || !targetUserId) {
            return NextResponse.json({ success: false, message: "Invalid payload" }, { status: 400 });
        }
        if (targetUserId === clientUserId) {
            return NextResponse.json(
                { success: false, message: "Use Leave Squad to leave" },
                { status: 400 },
            );
        }

        const squad = await db.orm.public.Squads.where({ id: squadId }).include("members").first();
        if (!squad) {
            return NextResponse.json({ success: false, message: "Squad not found" }, { status: 404 });
        }

        const actor = squad.members?.find((m: any) => m.user_id === clientUserId);
        const target = squad.members?.find((m: any) => m.user_id === targetUserId);

        if (!actor) {
            return NextResponse.json({ success: false, message: "You're not in this squad" }, { status: 403 });
        }
        if (!target) {
            return NextResponse.json({ success: false, message: "Target is not in this squad" }, { status: 404 });
        }
        if (target.role === SQUAD_ROLES.LEADER) {
            return NextResponse.json({ success: false, message: "Cannot kick the leader" }, { status: 403 });
        }
        if (!canManageRole(actor.role, target.role)) {
            return NextResponse.json({ success: false, message: "Insufficient permissions" }, { status: 403 });
        }

        const deleted = await db.orm.public.SquadMembers.where({ id: target.id }).delete();
        if (!deleted) {
            return NextResponse.json({ success: false, message: "Kick failed" }, { status: 500 });
        }

        return NextResponse.json({ success: true, message: "Member kicked" });
    } catch (err) {
        console.error("Kick Error:", err);
        return NextResponse.json({ success: false, message: "Server Error" }, { status: 500 });
    }
}