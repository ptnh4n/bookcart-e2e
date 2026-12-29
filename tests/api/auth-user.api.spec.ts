import { expect, test } from "../../src/fixtures/test-fixtures";
import { buildUserRegistration, generateUniqueUsername } from "../../src/utils/test-data";

test.describe("Auth & User API", () => {
  test("validates username availability, registers a user, and logs in", async ({
    api,
  }) => {
    const user = buildUserRegistration();

    const beforeRes = await api.validateUserName(user.username);
    expect(beforeRes.status()).toBe(200);
    expect(await beforeRes.json()).toBe(true);

    const session = await api.registerAndLogin(user);
    expect(session.token).toBeTruthy();
    expect(session.userDetails.username).toBe(user.username);
    expect(session.userDetails.userTypeName).toBe("User");
    expect(session.userDetails.userId).toBeGreaterThan(0);

    const afterRes = await api.validateUserName(user.username);
    expect(afterRes.status()).toBe(200);
    expect(await afterRes.json()).toBe(false);

    const countRes = await api.getCartItemCount(session.userDetails.userId);
    expect(countRes.status()).toBe(200);
    expect(await countRes.json()).toBe(0);
  });

  test("rejects invalid login credentials with 401", async ({ api }) => {
    const res = await api.login(generateUniqueUsername("no"), "WrongPass123");
    expect(res.status()).toBe(401);
  });

  test("rejects invalid registration payloads with 400", async ({ api }) => {
    const weakPassword = buildUserRegistration({
      password: "weak",
      confirmPassword: "weak",
    });
    expect((await api.registerUser(weakPassword)).status()).toBe(400);

    const mismatch = buildUserRegistration({
      password: "ValidPass123",
      confirmPassword: "DifferentPass123",
    });
    expect((await api.registerUser(mismatch)).status()).toBe(400);
  });
});

