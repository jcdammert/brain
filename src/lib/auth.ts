// Single-user mode. Every row is owned by this synthetic user id.
// When you want real auth later, replace this with a Clerk/NextAuth/etc lookup.
export const SINGLE_USER_ID = "johann";

export function getUserId(): string {
  return SINGLE_USER_ID;
}
