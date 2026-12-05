import { test } from "node:test";
import assert from "node:assert/strict";
import { findOrCreateByKennitala } from "../byKennitala.js";

function kt(first8 = "01019012", century = "9") {
  const w = [3, 2, 7, 6, 5, 4, 3, 2];
  const s = w.reduce((a, x, i) => a + x * Number(first8[i]), 0);
  return `${first8}${(11 - (s % 11)) % 11}${century}`;
}
const PERSON = kt();
const COMPANY = "6702200440";

function row(extra = {}) {
  return {
    id: "c1",
    name: "Blessing ehf.",
    kind: "company",
    discount_pct: 0,
    account: null,
    ...extra,
  };
}

function fakeDb({ local = null, recentMiss = false } = {}) {
  const writes = [];
  const supabase = {
    from(table) {
      const q = {
        select() { return q; },
        eq() { return q; },
        gte() { return q; },
        maybeSingle: async () => ({ data: table === "customers" ? local : null, error: null }),
        single: async () => ({ data: row(), error: null }),
        insert(r) {
          writes.push({ table, row: r });
          if (table === "customer_registry_lookups") {
            return Promise.resolve({ error: null });
          }
          return q;
        },
        limit() {
          if (table === "customer_registry_lookups") {
            return Promise.resolve({ data: recentMiss ? [{ id: 1 }] : [], error: null });
          }
          return q;
        },
      };
      return q;
    },
  };
  return { supabase, writes };
}

test("an invalid kennitala never reaches the register", async () => {
  let called = false;
  const r = await findOrCreateByKennitala({
    supabase: fakeDb().supabase,
    provider: { name: "ja", lookup: async () => { called = true; } },
    kennitala: "123",
  });
  assert.equal(r.status, "invalid");
  assert.equal(called, false);
});

test("a company kennitala is looked up and saved when Já returns a name", async () => {
  const { supabase, writes } = fakeDb();
  const r = await findOrCreateByKennitala({
    supabase,
    provider: {
      name: "ja-gagnatorg",
      lookup: async (_kt, opts) => {
        assert.equal(opts.kind, "company");
        return { status: "hit", person: { name: "Blessing ehf.", address: "X", postalCode: "101", town: "Reykjavík" }, http: 200 };
      },
    },
    kennitala: COMPANY,
  });
  assert.equal(r.status, "created");
  assert.equal(r.customer?.name, "Blessing ehf.");
  const created = writes.find((w) => w.table === "customers");
  assert.equal(created.row.created_from, "ja-lookup");
  assert.equal(created.row.kind, "company");
});

test("without a key, a company is typed in by hand and a person is registry-off", async () => {
  assert.equal((await findOrCreateByKennitala({ supabase: fakeDb().supabase, provider: null, kennitala: COMPANY })).status, "company");
  assert.equal((await findOrCreateByKennitala({ supabase: fakeDb().supabase, provider: null, kennitala: PERSON })).status, "registry-off");
});

test("a 401 on the person register is not cached as a miss", async () => {
  const { supabase, writes } = fakeDb();
  const r = await findOrCreateByKennitala({
    supabase,
    provider: { name: "ja-gagnatorg", lookup: async () => ({ status: "unavailable", http: 401 }) },
    kennitala: PERSON,
  });
  assert.equal(r.status, "registry-off");
  assert.equal(writes.some((w) => w.table === "customer_registry_lookups"), false);
});

test("a hit whose save fails is still logged, and still fails", async () => {
  const { supabase, writes } = fakeDb();
  const from = supabase.from;
  // The customer insert is refused, as a database check would refuse it.
  supabase.from = (table) => {
    const q = from(table);
    if (table === "customers") q.single = async () => ({ data: null, error: { code: "23514", message: "check" } });
    return q;
  };
  await assert.rejects(
    findOrCreateByKennitala({
      supabase,
      provider: { name: "ja", lookup: async () => ({ status: "hit", http: 200, person: { name: "Test ehf." } }) },
      kennitala: COMPANY,
    }),
  );
  const log = writes.find((w) => w.table === "customer_registry_lookups");
  assert.ok(log, "the paid lookup is in the log");
  assert.equal(log.row.outcome, "hit");
  assert.equal(log.row.customer_id, null);
});
