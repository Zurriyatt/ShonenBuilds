import { NextRequest, NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { NameParser } from "@/lib/algorithms/squadsSection";
import { or } from "@prisma/orm-postgres/orm-client"; // Import or just like in your friends API
import { atoi } from "@/lib/algorithms/squadsSection";
export async function GET(request: NextRequest) {
    try {
        // 1. Parse params
        const { searchParams } = new URL(request.url);
        // Assuming frontend sends { query: "Shadow" } or { query: "#SHD" }
        let searchStr = searchParams.get("q") || "";
        let page:number = atoi(searchParams.get("p") as string) || 0 ;
        if(page<0)page=0;


        // 2. Clean the string using your parser
        searchStr = NameParser(searchStr);

        // 3. Strip the '#' if they typed it
        if (searchStr.startsWith("#")) {
            searchStr = searchStr.slice(1);
        }

        // 4. Validate
        if (searchStr.length < 3 || searchStr.length > 15) {
            return NextResponse.json(
                { success: false, message: "Search must be between 3 and 15 characters" },
                { status: 400 },
            );
        }

        // 5. THE PRISMA 8 QUERY    
        // "Find a squad where the name contains the string OR the tag contains the string" maximally limit of 20 for now

        const limit = 20;
        const pattern = `%${searchStr}%`;
        const squads = await db.orm.public.Squads.where((s: any) => or(s.name.ilike(pattern), s.tag.ilike(pattern)))
            .include("members",(m: any) =>
                m.include("user", (u: any) => u.select("id", "username", "avatar", "world", "path")),
            )
            .orderBy((s: any) => s.created_at.asc())
            .limit(limit)
            .offset(page*limit)
            .all();

        // 6. Return Response
        return NextResponse.json(
            {
                success: true,
                data: squads,
            },
            { status: 200 },
        );
    } catch (error) {
        console.error("API Error:", error);
        return NextResponse.json(
            {
                success: false,
                message: "Internal Server Error",
                error: error instanceof Error ? error.message : "Unknown error",
            },
            { status: 500 },
        );
    }
}
