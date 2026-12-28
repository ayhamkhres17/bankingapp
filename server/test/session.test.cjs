process.env.JWT_SECRET = "test-only-secret";
process.env.COOKIE_SECURE = "true";
const request = require("supertest");
const bcrypt = require("bcryptjs");
const app = require("../dist/app").default;
const User = require("../dist/models/User").default;
const { sessions, redisSessions } = require("../dist/repositories/sessions");
const { readToken } = require("../dist/utils/jwt");
const headers = { Origin: "http://localhost:5173", "X-NovaBank": "1" };
const post = (action, cookie = "") => request(app).post("/api/auth/" + action).set(headers).set("Cookie", cookie);
const status = cookie => request(app).get("/api/auth/session").set("Cookie", cookie);
const pair = res => res.headers["set-cookie"].map(c => c.split(";")[0]);
const login = () => post("login").send({ email: "alex@example.com", password: "pass" }).expect(200);
beforeEach(() => {
  const db = new Map();
  jest.spyOn(User, "findOne").mockResolvedValue({ _id: "123", isVerified: true, passwordHash: bcrypt.hashSync("pass", 4) });
  jest.spyOn(sessions, "create").mockImplementation(async (id, v) => { db.set(id, v); });
  jest.spyOn(sessions, "active").mockImplementation(async id => db.has(id));
  jest.spyOn(sessions, "rotate").mockImplementation(async (id, old, next) => {
    if (db.get(id) !== old) return false;
    db.set(id, next);
    return true;
  });
  jest.spyOn(sessions, "revoke").mockImplementation(async id => { db.delete(id); });
});
afterEach(() => { jest.useRealTimers(); jest.restoreAllMocks(); });
test("login sets scoped HttpOnly cookies without exposing credentials in JSON", async () => {
  const res = await login();
  expect(res.body.token).toBeUndefined();
  expect(res.body.user.passwordHash).toBeUndefined();
  const [a, r] = res.headers["set-cookie"];
  for (const value of [a, r]) expect(value).toMatch(/HttpOnly; Secure; SameSite=Lax/);
  expect(a).toMatch(/Max-Age=600; Path=\//);
  expect(r).toMatch(/Max-Age=604800; Path=\/api\/auth/);
  expect(res.headers["access-control-allow-credentials"]).toBe("true");
  expect(res.headers["access-control-allow-origin"]).toBe(headers.Origin);
});
test("access expires, refresh rotates without extending seven days, old refresh revokes family", async () => {
  jest.useFakeTimers({ doNotFake: ["nextTick", "setImmediate", "setTimeout"] });
  const [a, r] = pair(await login());
  await status(a).expect(204);
  jest.setSystemTime(Date.now() + 601000);
  await status(a).expect(401);
  const [a2, r2] = pair(await post("refresh", r).expect(204));
  expect(r2).not.toBe(r);
  expect(readToken(r2, "refresh").exp).toBe(readToken(r, "refresh").exp);
  await status(a2).expect(204);
  await post("refresh", r).expect(401);
  await status(a2).expect(401);
  await post("refresh", r2).expect(401);
});
test("logout immediately revokes copied cookies but leaves other logins active", async () => {
  const [a, r] = pair(await login());
  const [other] = pair(await login());
  const out = await post("logout", a + "; " + r).expect(204);
  expect(out.headers["set-cookie"]).toHaveLength(2);
  await status(a).expect(401);
  await post("refresh", r).expect(401);
  await status(other).expect(204);
});
test("rejects swapped tokens and missing CSRF header or foreign origin", async () => {
  const [a, r] = pair(await login());
  await status(r.replace("nb_refresh", "nb_access")).expect(401);
  await post("refresh", a.replace("nb_access", "nb_refresh")).expect(401);
  await request(app).post("/api/auth/logout").set("Cookie", r).expect(403);
  await post("logout", r).set("Origin", "https://invalid.example").expect(403);
  await status(a).expect(204);
});
test("two concurrent rotations cannot both succeed", async () => {
  const [,r] = pair(await login());
  const replies = await Promise.all([post("refresh", r), post("refresh", r)]);
  expect(replies.map(r => r.status).sort()).toEqual([204,401]);
});
test("store outage fails closed", async () => {
  const [a] = pair(await login());
  sessions.active.mockRejectedValueOnce(new Error("offline"));
  await status(a).expect(503);
});
test("Redis adapter uses absolute TTL and atomic rotation, never switches stores", async () => {
  const redis = redisSessions("https://example.invalid","test");
  const mock = jest.spyOn(global, "fetch");
  for (const result of ["OK",1,1,0,1]) mock.mockResolvedValueOnce(Response.json({result}));
  await redis.create("id","v",1234);
  expect(await redis.active("id")).toBe(true);
  expect(await redis.rotate("id","v","v2")).toBe(true);
  expect(await redis.rotate("id","v","v2")).toBe(false);
  await redis.revoke("id");
  const commands = mock.mock.calls.map(([,options]) => JSON.parse(options.body));
  expect(commands[0]).toEqual(["SET","novabank:session:id","v","EXAT",1234,"NX"]);
  expect(commands[2]).toEqual(["EVAL",expect.stringContaining("KEEPTTL"),1,"novabank:session:id","v","v2"]);
  mock.mockResolvedValueOnce(new Response("",{status:503}));
  await expect(redis.active("id")).rejects.toThrow("unavailable");
});

test("OTP verification starts a cookie session with no token in the response", async () => {
  const VerificationCode = require("../dist/models/VerificationCode").default;
  User.findOne.mockResolvedValue({ _id: "123", isVerified: false, save: jest.fn() });
  jest.spyOn(VerificationCode, "findOne").mockReturnValue({ sort: async () => ({
    codeHash: bcrypt.hashSync("123456", 4), expiresAt: new Date(Date.now() + 60000),
  }) });
  jest.spyOn(VerificationCode, "deleteMany").mockResolvedValue({});
  const res = await post("verify").send({email:"alex@example.com",code:"123456"}).expect(200);
  expect(res.body.token).toBeUndefined();
  await status(pair(res)[0]).expect(204);
});
