export interface UserResponse {
    uuid: string;
    firstName: string;
    lastName: string;
    licence?: string | null;
    active?: boolean;
    username?: string;
    bio?: string | null;
    /** image uuids of the profile and cover photos */
    avatarUuid?: string | null;
    coverUuid?: string | null;
}
