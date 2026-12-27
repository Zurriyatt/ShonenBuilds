import { NextRequest, NextResponse } from "next/server";
import { authVerify } from "@/lib/auth/verify";
import { db } from "@/prisma/db";
import { SQUAD_ROLES } from "@/lib/types/squads";

export async function POST(req: NextRequest) {
    try {
        const verify = await authVerify({ req, skipStreak: true });
        if (!verify.success || !verify.data?.userId) {
            return NextResponse.json({ success: false, message: "Not Authorized!" }, { status: 401 });
        }
        const clientUserId = verify.data.userId;

        const { squadId } = await req.json();
        if (!squadId) {
            return NextResponse.json({ success: false, message: "Invalid squad ID" }, { status: 400 });
        }

        // 1. Verify user is actually in this squad (VALID)
        const membership = await db.orm.public.SquadMembers.where({ user_id: clientUserId, squad_id: squadId }).first();

        if (!membership) {
            return NextResponse.json({ success: false, message: "You're not in this squad" }, { status: 404 });
        }

        // 2. Leader path — disband entire squad
        if (membership.role === SQUAD_ROLES.LEADER) {
            await db.orm.public.Squads.where({ id: squadId }).delete();
            return NextResponse.json({ success: true, message: "Squad disbanded" });
        }

        // 3. Non-leader path — just remove self
        await db.orm.public.SquadMembers.where({ id: membership.id }).delete();
        return NextResponse.json({ success: true, message: "You left the squad" });
    } catch (err) {
        console.error("Leave Error:", err);
        return NextResponse.json({ success: false, message: "Server Error" }, { status: 500 });
    }
}
