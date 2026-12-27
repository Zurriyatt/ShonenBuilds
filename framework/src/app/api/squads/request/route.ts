import { NextRequest, NextResponse } from "next/server";
import { authVerify } from "@/lib/auth/verify";
import { db } from "@/prisma/db";
import { MAX_MEMBERS } from "@/lib/types/squads";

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

        // 1. User must not be in ANY squad — this is the real gate now
        const membership = await db.orm.public.SquadMembers.where({ user_id: clientUserId }).first();
        if (membership) {
            return NextResponse.json({ success: false, message: "Leave your current squad first" }, { status: 409 });
        }

        // 2. Squad exists + not full
        const squad = await db.orm.public.Squads.where({ id: squadId }).include("members").first();
        if (!squad) {
            return NextResponse.json({ success: false, message: "Squad not found" }, { status: 404 });
        }
        if ((squad.members?.length ?? 0) >= MAX_MEMBERS) {
            return NextResponse.json({ success: false, message: "Squad is full" }, { status: 409 });
        }

        // 3. Already requested THIS squad?
        const existing = await db.orm.public.SquadRequests.where({ squad_id: squadId, user_id: clientUserId }).first();
        if (existing) {
            return NextResponse.json({ success: false, message: "Already requested this squad" }, { status: 409 });
        }

        // 4. Create (catch unique violation → 409)
        await db.orm.public.SquadRequests.create({
            squad_id: squadId,
            user_id: clientUserId,
        });
        return NextResponse.json({ success: true, message: "Request sent!" }, { status: 201 });
    } catch (err) {
        console.error("Squad Request Error:", err);
        return NextResponse.json({ success: false, message: "Server Error" }, { status: 500 });
    }
}
