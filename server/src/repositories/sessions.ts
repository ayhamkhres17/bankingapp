import mongoose from "mongoose";

export interface Sessions {
  create(id: string, version: string, expires: number): Promise<void>;
  active(id: string): Promise<boolean>;
  rotate(id: string, previous: string, next: string): Promise<boolean>;
  revoke(id: string): Promise<void>;
}

const schema = new mongoose.Schema({
  _id: String,
  version: { type: String, required: true },
  expiresAt: { type: Date, required: true, expires: 0 },
});
const Session = mongoose.model("LoginSession", schema);
const live = (_id: string) => ({ _id, expiresAt: { $gt: new Date() } });

const mongo: Sessions = {
  async create(_id, version, expires) {
    await Session.create({ _id, version, expiresAt: new Date(expires * 1000) });
  },
  async active(id) { return Boolean(await Session.exists(live(id))); },
  async rotate(id, previous, next) {
    const result = await Session.updateOne({ ...live(id), version: previous }, { $set: { version: next } });
    return result.modifiedCount === 1;
  },
  async revoke(id) { await Session.deleteOne({ _id: id }); },
};

// Upstash Redis REST. Never switch stores on a network failure.
export function redisSessions(url: string, token: string): Sessions {
  if (!token || new URL(url).protocol !== "https:") throw new Error("Invalid Redis configuration");
  async function command(...args: (string | number)[]) {
    const response = await fetch(url, {
      method: "POST", redirect: "error", signal: AbortSignal.timeout(3000),
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: JSON.stringify(args),
    });
    if (!response.ok) throw new Error("Redis unavailable");
    const data = await response.json() as { result?: unknown; error?: string };
    if (data.error || data.result === undefined) throw new Error("Redis command failed");
    return data.result;
  }
  const key = (id: string) => "novabank:session:" + id;
  // Compare-and-swap in one operation, preserving the original expiry.
  const script = "if redis.call('GET',KEYS[1]) ~= ARGV[1] then return 0 end " +
    "redis.call('SET',KEYS[1],ARGV[2],'KEEPTTL') return 1";
  return {
    async create(id, version, expires) {
      if (await command("SET", key(id), version, "EXAT", expires, "NX") !== "OK")
        throw new Error("Could not create session");
    },
    async active(id) { return await command("EXISTS", key(id)) === 1; },
    async rotate(id, previous, next) {
      return await command("EVAL", script, 1, key(id), previous, next) === 1;
    },
    async revoke(id) { await command("DEL", key(id)); },
  };
}

const { UPSTASH_REDIS_REST_URL: url, UPSTASH_REDIS_REST_TOKEN: token } = process.env;
export const sessions = url || token ? redisSessions(url || "", token || "") : mongo;
