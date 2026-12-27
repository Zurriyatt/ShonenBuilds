import { NextResponse, NextRequest } from "next/server";
import { authVerify } from "@/lib/auth/verify";
import { db } from "@/prisma/db";
import { dbConnectionStates } from "@/lib/types/friendsTypes";
import { GetFriendsReturnState } from "@/lib/types/friendsTypes";

export async function POST(req: NextRequest) {
    try {
        const verification = await authVerify({ req });
        if (!verification.success || !verification.data?.userId) {
            return NextResponse.json<GetFriendsReturnState>({ success: false, data: null }, { status: 401 });
        }

        const body = await req.json();
        const clientUserId = verification.data.userId;
        const targetUserId = body?.targetId || "";
        if (typeof targetUserId !== "string" || targetUserId.trim().length < 3) {
            return NextResponse.json({ success: false, message: "Invalid Id!" }, { status: 400 });
        }

        if (clientUserId === targetUserId) {
            return NextResponse.json({ success: false, message: "Cannot delete yourself" }, { status: 400 });
        }
        const [IdA, IdB] = targetUserId > clientUserId ? [clientUserId, targetUserId] : [targetUserId, clientUserId];

        //already in connection
        const connection = await db.orm.public.Connection.where({
            userAId: IdA,
            userBId: IdB,
        }).first();

        if (!connection) {
            return NextResponse.json(
                { success: false, message: "You are not in connection with target user!" },
                { status: 404 },
            );
        }
        if (connection.currentState === dbConnectionStates.pending) {
            return NextResponse.json({ success: false, message: "The connection is pending!" }, { status: 400 });
        }

        await db.orm.public.Connection.where({
            userAId: IdA,
            userBId: IdB,
        }).deleteAll();

        return NextResponse.json({ success: true, message: "Connection Removed" }, { status: 200 });
    } catch (err) {
        console.error("Error fetching connections:", err);
        return NextResponse.json<GetFriendsReturnState>({ success: false, data: null }, { status: 500 });
    }
}
