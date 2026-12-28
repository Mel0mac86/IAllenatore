export type Role = "trainer" | "client";
export type ChatMessage = { id: string; sender: Role; body: string; at: string; read: boolean };
export const MAX_MESSAGE = 2000;
