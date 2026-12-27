import { NextRequest, NextResponse } from "next/server";
import { authVerify } from "@/lib/auth/verify";
import { db } from "@/prisma/db";
import { MAX_MEMBERS, canManageRole, SQUAD_ROLES } from "@/lib/types/squads";

export async function POST(req: NextRequest) {
    try {
        // 1. Auth — 401
        const verify = await authVerify({ req, skipStreak: true });
        if (!verify.success || !verify.data?.userId) {
            return NextResponse.json({ success: false, message: "Not Authorized!" }, { status: 401 });
        }
        const clientUserId = verify.data.userId;

        // 2. Payload — 400
        const { requestId, action } = await req.json();
        if (!requestId || !["accept", "reject"].includes(action)) {
            return NextResponse.json({ success: false, message: "Invalid payload" }, { status: 400 });
        }

        // 3. Request exists — 404
        const request = await db.orm.public.SquadRequests.where({ id: requestId }).first();
        if (!request) {
            return NextResponse.json({ success: false, message: "Request not found" }, { status: 404 });
        }

        // 4. Squad exists + members loaded — 404
        const squad = await db.orm.public.Squads
            .where({ id: request.squad_id })
            .include("members")
            .first();
        if (!squad) {
            return NextResponse.json({ success: false, message: "Squad not found" }, { status: 404 });
        }

        // 5. Actor must be a manager in this squad — 403
        const actor = squad.members?.find((m: any) => m.user_id === clientUserId);
        if (!actor) {
            return NextResponse.json({ success: false, message: "You're not in this squad" }, { status: 403 });
        }
        if (!canManageRole(actor.role, SQUAD_ROLES.MEMBER)) {
            return NextResponse.json({ success: false, message: "Insufficient permissions" }, { status: 403 });
        }

        // 6. Reject path — just delete the request
        if (action === "reject") {
            await db.orm.public.SquadRequests.where({ id: requestId }).delete();
            return NextResponse.json({ success: true, message: "Request rejected" });
        }

        // ── Accept path ──

        // 7a. Target already joined another squad — 409, clean up dead request
        const targetMembership = await db.orm.public.SquadMembers
            .where({ user_id: request.user_id })
            .first();
        if (targetMembership) {
            await db.orm.public.SquadRequests.where({ id: requestId }).delete();
            return NextResponse.json(
                { success: false, message: "User already joined another squad" },
                { status: 409 },
            );
        }

        // 7b. Squad full — 409, keep request for retry
        if ((squad.members?.length ?? 0) >= MAX_MEMBERS) {
            return NextResponse.json({ success: false, message: "Squad is full" }, { status: 409 });
        }

        // 7c. Add member + remove request
        await db.orm.public.SquadMembers.create({
            squad_id: request.squad_id,
            user_id: request.user_id,
            role: SQUAD_ROLES.MEMBER,
        });
        await db.orm.public.SquadRequests.where({ id: requestId }).delete();

        return NextResponse.json({ success: true, message: "Request accepted" });
    } catch (err: any) {
        // Unique violation on SquadMembers.user_id → someone raced the accept
        const isUnique = err?.code === "23505" || err?.code === "P2002" || err?.message?.includes("unique");
        if (isUnique) {
            return NextResponse.json(
                { success: false, message: "User already joined another squad" },
                { status: 409 },
            );
        }
        console.error("Respond Error:", err);
        return NextResponse.json({ success: false, message: "Server Error" }, { status: 500 });
    }
}