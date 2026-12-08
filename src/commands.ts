/** Command menu: one table, scoped to admin chats — see docs/bot-optimization.md §6. */

import type { Api } from "grammy";

export interface BotCommand {
  command: string;
  description: string;
}

export const COMMANDS: BotCommand[] = [
  { command: "ban", description: "Ban a user (reply to their message)" },
  { command: "unban", description: "Unban a user" },
];

type MenuApi = Pick<Api, "deleteMyCommands" | "setMyCommands">;

/**
 * Clear the legacy default-scope menu, then register COMMANDS for each admin chat.
 * Non-positive ids are skipped: BOT_ADMIN_IDS also carries channel/group ids used for
 * sender-chat authorization, and Telegram has no command menus there. Every Telegram
 * call is individually guarded: a failure is one logged line and never fatal.
 */
export async function syncCommandMenu(api: MenuApi, adminIds: number[]): Promise<void> {
  try {
    await api.deleteMyCommands({ scope: { type: "default" } });
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    console.error(`[Commands] Failed to clear the default-scope menu (non-fatal): ${reason}`);
  }
  for (const chatId of adminIds) {
    if (chatId <= 0) continue;
    try {
      await api.setMyCommands(COMMANDS, { scope: { type: "chat", chat_id: chatId } });
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      console.error(`[Commands] Menu not set for admin ${chatId} (non-fatal): ${reason}`);
    }
  }
}
