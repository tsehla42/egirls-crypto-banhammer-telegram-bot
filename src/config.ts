import { config as loadEnv } from "dotenv";
import env from "env-var";

if (process.env.NODE_ENV !== "production") {
  loadEnv();
}

export const BOT_TOKEN = env.get("BOT_TOKEN").required().asString();
export const CHAT_ID = env.get("CHAT_ID").required().asIntNegative();
export const ID_VIOLATIONS_LOG_CHANNEL = env.get("ID_VIOLATIONS_LOG_CHANNEL").required().asIntNegative();

export const WHITELISTED_CHAT_IDS: number[] = env
  .get("WHITELISTED_CHAT_IDS")
  .default("")
  .asString()
  .split(",")
  .filter(Boolean)
  .map(Number);

export const BOT_ADMIN_IDS: number[] = env
  .get("BOT_ADMIN_IDS")
  .default("")
  .asString()
  .split(",")
  .filter(Boolean)
  .map(Number);
