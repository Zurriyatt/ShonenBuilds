import { NextRequest, NextResponse } from "next/server";
import { authVerify } from "@/lib/auth/verify";
import { db } from "@/prisma/db";
import { SQUAD_ROLES } from "@/lib/types/squads";
import { NameParser } from "@/lib/algorithms/squadsSection";

export async function POST(req: NextRequest) {
    try {
        const { nameStr, tag } = await req.json();

        // 1. Custom Parser & Validation
        const name = NameParser(nameStr);
        // In your /api/squads/create route:

        // 1. Strip any leading '#' they might have typed in the UI
        let cleanTag = tag.startsWith("#") ? tag.slice(1) : tag;
        cleanTag = cleanTag.trim();

        // 2. The Validation: Exactly 3 characters, Alphanumeric ONLY.
        // The regex /^[a-zA-Z0-9]{3}$/
        if (!cleanTag || !/^[a-zA-Z0-9]{3}$/.test(cleanTag)) {
            return NextResponse.json(
                { success: false, message: "Tag must be exactly 3 letters or numbers (no symbols)." },
                { status: 400 },
            );
        }
        if (!name || !tag || name.length < 3 || name.length > 15 || cleanTag.length != 3) {
            return NextResponse.json(
                { success: false, message: "Name and Tag are required (Name min 3 and max 15 chars)" },
                { status: 400 },
            );
        }

        // 2. Auth
        const verify = await authVerify({ req });
        if (!verify.success || !verify.data?.userId) {
            return NextResponse.json({ success: false, message: "Not Authorized!" }, { status: 401 });
        }
        const userId = verify.data.userId;

        // 3. Pre-checks (WITH .first())
        const squadCheck = await db.orm.public.Squads.where({ name: name }).first();
        if (squadCheck) {
            return NextResponse.json({ success: false, message: "Squad Already exists!" }, { status: 409 });
        }

        const memeberCheck = await db.orm.public.SquadMembers.where({ user_id: userId }).first();
        if (memeberCheck) {
            return NextResponse.json(
                { success: false, message: "Single user can't join multiple squads!" },
                { status: 409 },
            );
        }

        // 4. Transaction
        const newSquad = await db.transaction(async (tx: any) => {
            const squad = await tx.orm.public.Squads.create({
                name: name,
                tag: cleanTag,
                created_by: userId,
            });

            await tx.orm.public.SquadMembers.create({
                squad_id: squad.id,
                user_id: userId,
                role: SQUAD_ROLES.LEADER,
            });

            return squad;
        });

        // 5. Success (success: true!)
        return NextResponse.json(
            { success: true, message: "Squad Created Successfully!", data: newSquad },
            { status: 201 },
        );
    } catch (err) {
        console.error("Create Squad Error:", err);
        return NextResponse.json(
            { success: false, message: "Server Error, submit report if not get fixed!" },
            { status: 500 },
        );
    }
}
