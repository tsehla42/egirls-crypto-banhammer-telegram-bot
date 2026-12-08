import { Bot, GrammyError, HttpError, type ErrorHandler } from "grammy";
import { autoRetry } from "@grammyjs/auto-retry";
import { BOT_ADMIN_IDS, BOT_TOKEN } from "./config";
import { syncCommandMenu } from "./commands";
import { handleBotChatMemberUpdate, handleBanCommand, handleUnbanCommand, handleMessage } from "./handlers";
import { startHeartbeat } from "./heartbeat";
import { onShutdown } from "./shutdown";

const bot = new Bot(BOT_TOKEN as string);
bot.api.config.use(autoRetry());

const errorHandler: ErrorHandler = (err) => {
  const ctx = err.ctx;
  console.error(`[Bot] Error while handling update ${ctx.update.update_id}:`);
  const e = err.error;
  if (e instanceof GrammyError) {
    console.error(`[Bot] Telegram API error: ${e.description}`);
  } else if (e instanceof HttpError) {
    console.error(`[Bot] Network error: ${e}`);
  } else {
    console.error(`[Bot] Unknown error:`, e);
  }
};
bot.catch(errorHandler);

bot.command("ban", handleBanCommand);
bot.command("unban", handleUnbanCommand);
bot.on("my_chat_member", async (ctx) => await handleBotChatMemberUpdate(ctx));
bot.on("message", (ctx) => handleMessage(ctx));
bot.on("edited_message", (ctx) => handleMessage(ctx, true));

const stopHeartbeat = startHeartbeat();

onShutdown((signal) => {
  console.log(`[Bot] ${signal} received, shutting down...`);
  stopHeartbeat();
  try {
    bot.stop();
  } catch (error) {
    console.error("[Bot] Error while stopping:", error);
  }
  process.exit(0);
});

const startBot = async () => {
  try {
    console.log("[Bot] Starting bot...");
    const me = await bot.api.getMe();
    console.log(`[Bot] Bot is up and running as @${me.username}`);
    await syncCommandMenu(bot.api, BOT_ADMIN_IDS);
    await bot.start();
  } catch (error) {
    console.error("[Bot] Failed to start bot:", error);
    process.exit(1);
  }
};

startBot();