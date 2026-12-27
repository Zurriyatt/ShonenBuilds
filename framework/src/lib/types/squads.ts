// framework/src/lib/types/squads.ts

export const SQUAD_ROLES = {
    LEADER: "leader",
    CO_LEADER: "co-leader",
    SUPERIOR: "superior",
    MEMBER: "member",
} as const;

// This creates a union type: "creator" | "leader"| "superior" | "member"
export type SquadRole = typeof SQUAD_ROLES[keyof typeof SQUAD_ROLES];
export const MAX_MEMBERS = 10;
/**
 * Hierarchy ranking. Higher number = more power.
 * Used for sorting the UI and checking permissions.
 */

export function getMembers(maxMembers: number): Record<SquadRole, number> {
    const leader = 1;
    const coLeader = Math.max(1, Math.floor(maxMembers / 10)); // 1 per 10 members (1 at 10, 2 at 20, 3 at 30)
    const superior = Math.max(1, Math.floor(maxMembers * 0.3)); // ~30% superiors (3 at 10, 6 at 20, 9 at 30)
    const member = maxMembers - (leader + coLeader + superior); // Remainder fills standard members

    return {
        [SQUAD_ROLES.LEADER]: leader,
        [SQUAD_ROLES.CO_LEADER]: coLeader,
        [SQUAD_ROLES.SUPERIOR]: superior,
        [SQUAD_ROLES.MEMBER]: member,
    };
}

export const ROLE_POWER: Record<SquadRole, number> = {
    [SQUAD_ROLES.LEADER]: MAX_MEMBERS*9,
    [SQUAD_ROLES.CO_LEADER]: 50,
    [SQUAD_ROLES.SUPERIOR]: 10,
    [SQUAD_ROLES.MEMBER]: 5,
};

export function canManageRole(actorRole: SquadRole, targetRole: SquadRole): boolean {
    // If I have more power than them, I can kick/promote/demote them.
    return ROLE_POWER[actorRole] > ROLE_POWER[targetRole];
}
