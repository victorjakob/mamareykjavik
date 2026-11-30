import { test } from "node:test";
import assert from "node:assert/strict";
import { personFromPayload, businessFromPayload, getRegistryProvider } from "../registry.js";

test("maps a Já person, using the nominative street and town", () => {
  const p = personFromPayload({
    type: "person",
    name: "Jón Jónsson",
    permanent_address: {
      street: { nominative: "Laugavegur 1", dative: "Laugavegi 1" },
      postal_code: 101,
      town: { nominative: "Reykjavík", dative: "Reykjavík" },
    },
  });
  assert.deepEqual(p, { name: "Jón Jónsson", address: "Laugavegur 1", postalCode: "101", town: "Reykjavík" });
});

test("maps a Já business from postal or legal address", () => {
  const b = businessFromPayload({
    kennitala: "4308050530",
    full_name: "Já hf.",
    postal_address: { street: { nominative: "Bankastræti 5" }, postal_code: 101, town: { nominative: "Reykjavík" } },
  });
  assert.equal(b.name, "Já hf.");
  assert.equal(b.address, "Bankastræti 5");
  assert.equal(b.postalCode, "101");
});

test("no provider without JA_API_KEY", () => {
  assert.equal(getRegistryProvider({}), null);
});

function script(status, body) {
  return async (url, init) => {
    script.last = { url, auth: init.headers.Authorization };
    return { status, ok: status >= 200 && status < 300, json: async () => body };
  };
}

test("a company lookup hits /businesses with the raw key, no Bearer", async () => {
  const fetchImpl = script(200, { full_name: "Blessing ehf.", postal_address: { street: { nominative: "X" }, postal_code: 101, town: { nominative: "Reykjavík" } } });
  const p = getRegistryProvider({ JA_API_KEY: "secret-key" });
  const r = await p.lookup("6702200440", { kind: "company" }, fetchImpl);
  assert.equal(r.status, "hit");
  assert.equal(r.person.name, "Blessing ehf.");
  assert.equal(script.last.url, "https://api.ja.is/skra/v1/businesses/6702200440");
  assert.equal(script.last.auth, "secret-key");
});

test("404 is a miss, 401 is unavailable, a dropped network is an error", async () => {
  assert.equal((await getRegistryProvider({ JA_API_KEY: "k" }).lookup("0101303019", { kind: "person" }, script(404, {}))).status, "miss");
  assert.equal((await getRegistryProvider({ JA_API_KEY: "k" }).lookup("0101303019", { kind: "person" }, script(401, {}))).status, "unavailable");
  assert.equal((await getRegistryProvider({ JA_API_KEY: "k" }).lookup("0101303019", { kind: "person" }, async () => { throw new Error("down"); })).status, "error");
});

test("a 401 on people is remembered, so the register is not called again", async () => {
  let n = 0;
  const fetchImpl = async () => {
    n += 1;
    return { status: 401, ok: false, json: async () => ({}) };
  };
  const p = getRegistryProvider({ JA_API_KEY: "k" });
  assert.equal((await p.lookup("0101303019", { kind: "person" }, fetchImpl)).status, "unavailable");
  assert.equal((await p.lookup("0101303019", { kind: "person" }, fetchImpl)).status, "unavailable");
  assert.equal(n, 1);
});
