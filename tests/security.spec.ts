import { test, expect, APIRequestContext } from "@playwright/test";

async function register(
  request: APIRequestContext,
  email: string,
  password: string,
) {
  await request.post("/api/Users", {
    data: {
      email,
      password,
      passwordRepeat: password,
      securityQuestion: {
        id: 1,
        question: "Your eldest siblings middle name?",
      },
      securityAnswer: "x",
    },
  });
}

async function login(
  request: APIRequestContext,
  email: string,
  password: string,
) {
  const res = await request.post("/rest/user/login", {
    data: { email, password },
  });
  const body = await res.json();
  return {
    token: body.authentication.token as string,
    basketId: body.authentication.bid as number,
  };
}

test("login rejects SQL injection payload", async ({ request }) => {
  const res = await request.post("/rest/user/login", {
    data: { email: "' OR 1=1--", password: "anything" },
  });
  expect(res.status()).toBe(401); // FAILS on Juice Shop. That's your finding.
});

test("user cannot read another user's basket (IDOR)", async ({ request }) => {
  await register(request, "alice@demo.test", "Passw0rd!123");
  await register(request, "bob@demo.test", "Passw0rd!123");
  const alice = await login(request, "alice@demo.test", "Passw0rd!123");
  const bob = await login(request, "bob@demo.test", "Passw0rd!123");

  const res = await request.get(`/rest/basket/${bob.basketId}`, {
    headers: { Authorization: `Bearer ${alice.token}` },
  });
  expect([401, 403, 404]).toContain(res.status()); // FAILS: Alice can read Bob's basket
});
