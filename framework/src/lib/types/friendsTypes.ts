export enum ConnectionState {
    NONE = "NONE",
    OUTGOING_PENDING = "OUTGOING_PENDING",
    INCOMING_PENDING = "INCOMING_PENDING",
    CONNECTED = "CONNECTED",
}

export const dbConnectionStates = {
    pending: "pending",
    connected: "connected",
    rejected: "rejected",
} as const;

export interface ConnectionResponse {
    success: boolean;
    message: string;
    connectionStatus: ConnectionState;
    data?: unknown;
}
export interface GetFriendsReturnState {
    success: boolean;
    data: null | friendDataStructure[];
}

export interface friendDataStructure {
    userId: string;
    username: string;
    name: string;
    avatar: string;
    world: string;
    path: string;
}