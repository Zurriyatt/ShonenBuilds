import { NextRequest, NextResponse } from "next/server";
import { authVerify } from "@/lib/auth/verify";
import { db } from "@/prisma/db";

export async function POST(req: NextRequest) {
    try {
        // 1. Auth Check (401)
        const verify = await authVerify({ req, skipStreak: true });
        if (!verify.success || !verify.data?.userId) {
            return NextResponse.json({ success: false, message: "Not Authorized!" }, { status: 401 });
        }

        // 2. Get Squad ID from body
        const { squadId } = await req.json();
        if (!squadId) {
            return NextResponse.json({ success: false, message: "Invalid squad ID" }, { status: 400 });
        }
        // 3. Fetch Squad + Nested Members + Their User Profiles
        const squad = await db.orm.public.Squads.where({ id: squadId })
            .include("members")
            .include("members", (m: any) =>
                m.include("user", (u: any) => u.select("id", "username", "avatar", "world", "path")),
            )
            .include("SquadRequests")
            .include("SquadRequests", (r: any) =>
                r.include("user", (u: any) => u.select("id", "username", "avatar", "world", "path")),
            )
            .first();

        // 4. Check if squad exists (400)
        if (!squad) {
            return NextResponse.json({ success: false, message: "Squad not found" }, { status: 400 });
        }

        // 5. Return Success (200)
        return NextResponse.json({ success: true, data: squad }, { status: 200 });
    } catch (err) {
        console.error("Fetch Squad Error:", err);
        return NextResponse.json({ success: false, message: "Server Error" }, { status: 500 });
    }
}
