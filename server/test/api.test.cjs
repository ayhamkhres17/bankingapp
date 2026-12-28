const request = require("supertest");
const jwt = require("jsonwebtoken");
const app = require("../dist/app").default;
const User = require("../dist/models/User").default;
const Transaction = require("../dist/models/Transaction").default;
process.env.JWT_SECRET = "test-only-secret";
const { sessions } = require("../dist/repositories/sessions");
beforeEach(() => jest.spyOn(sessions, "active").mockResolvedValue(true));
const token = jwt.sign({ sid: "sid", jti: "jti", iss: "novabank", aud: "access", userId: "507f1f77bcf86cd799439011" }, process.env.JWT_SECRET, { expiresIn: "1h" });
const auth = { Cookie: "nb_access=" + token, "X-NovaBank": "1" };
afterEach(() => jest.restoreAllMocks());
test("health endpoint", async () => {
  await request(app).get("/api/health").expect(200, { status: "ok" });
});
test.each(["/api/users/me", "/api/transactions", "/api/transfers/507f1f77bcf86cd799439012/video"])("rejects anonymous access to %s", async path => {
  await request(app).get(path).expect(401);
});
test("rejects invalid registration", async () => {
  await request(app).post("/api/auth/register").set("X-NovaBank","1").send({ email: "bad" }).expect(400);
});
test("rejects negative transfer amount", async () => {
  await request(app).post("/api/transfers").set(auth).set("X-NovaBank","1").send({ recipientEmail: "alice@example.com", amount: -1 }).expect(400);
});
test("rejects incorrect password", async () => {
  jest.spyOn(User, "findOne").mockResolvedValue(null);
  await request(app).post("/api/auth/login").set("X-NovaBank","1").send({ email: "alice@example.com", password: "wrong" }).expect(401);
});
test("video room requires transfer ownership", async () => {
  const exists = jest.spyOn(Transaction, "exists").mockResolvedValue(null);
  await request(app).get("/api/transfers/507f1f77bcf86cd799439012/video").set(auth).expect(404);
  expect(exists).toHaveBeenCalledWith({ transferId: "507f1f77bcf86cd799439012", userId: "507f1f77bcf86cd799439011" });
});
test("video room uses unguessable opaque link", async () => {
  jest.spyOn(Transaction, "exists").mockResolvedValue({ _id: "id" });
  const response = await request(app).get("/api/transfers/507f1f77bcf86cd799439012/video").set(auth).expect(200);
  expect(response.body.url).toMatch(/^https:\/\/meet\.jit\.si\/NovaBank-[a-f0-9]{64}$/);
});
