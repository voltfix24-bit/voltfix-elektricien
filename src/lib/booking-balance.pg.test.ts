/**
 * Leadkosten uit Booking tegen de echte migraties, met de echte claim_lead ernaast.
 * Alleen een tijdelijke PostgreSQL 17 met een socket onder /tmp en verzonnen gegevens:
 *   BOOKING_BALANCE_TEST_PG_SOCKET=/tmp/... vitest run src/lib/booking-balance.pg.test.ts
 */
import { randomUUID } from "node:crypto";
import { readFileSync, readdirSync, realpathSync } from "node:fs";

import postgres, { type Sql } from "postgres";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

const socket = process.env["BOOKING_BALANCE_TEST_PG_SOCKET"];
type Row = Record<string, unknown>;

/** De migraties die monteurs, saldo en claim_lead maken, in hun eigen volgorde. */
const EARLIER = [
  "20260908141246",
  "20260908195208",
  "20260909103817",
  "20260912101956",
  "20260912122345",
  "20260913100854",
  "20260913100955",
  "20260913125728",
  "20260913175523",
  "20260913205531",
  "20260915204513",
  "20260915214643",
];

describe.skipIf(!socket)("leadkosten uit Booking op het monteurssaldo", () => {
  const name = `balance_test_${randomUUID().replaceAll("-", "")}`;
  let admin: Sql;
  let db: Sql;
  const one = async (query: Promise<readonly Row[]>) => (await query)[0]!["r"] as Row;
  const charge = (key: string, email = "a@example.test", cents = 2000, on: Sql = db) =>
    one(on`select booking_charge(${key}, ${email}, ${cents}, 'VFW-TEST') as r`);
  const reverse = (key: string) => one(db`select booking_reverse(${key}, 'VFW-TEST') as r`);
  const balance = async (id = A) =>
    (await db`select balance_cents from contractors where id = ${id}`)[0]!["balance_cents"];
  const ledger = (id = A) =>
    db`select kind, amount_cents, balance_after_cents from contractor_transactions
      where contractor_id = ${id} order by created_at, balance_after_cents desc`;
  const A = randomUUID();
  const B = randomUUID();

  beforeAll(async () => {
    const host = realpathSync(socket!);
    expect(host).toMatch(/^\/(private\/)?tmp\//);
    const options = { host, user: "postgres", onnotice: () => undefined };
    admin = postgres({ ...options, database: "postgres", max: 1 });
    await admin.unsafe(`create database ${name}`);
    db = postgres({ ...options, database: name, max: 40 });
    await db.unsafe(`
      do $$ begin
        if not exists (select from pg_roles where rolname='anon') then create role anon; end if;
        if not exists (select from pg_roles where rolname='authenticated') then create role authenticated; end if;
        if not exists (select from pg_roles where rolname='service_role') then create role service_role bypassrls; end if;
      end $$;
      create schema auth; create table auth.users (id uuid primary key);
      create function auth.uid() returns uuid language sql stable as $$ select null::uuid $$;
      create schema cron; create table cron.job (jobid bigint, jobname text);
      create function cron.schedule(text, text, text) returns bigint language sql as $$ select 1::bigint $$;
      create function cron.unschedule(bigint) returns boolean language sql as $$ select true $$;
      create table public.notification_outbox (id uuid, quote_request_id uuid, kind text, status text, attempts int, next_attempt_at timestamptz);
      -- Zoals op de echte omgeving: nieuwe tabellen en functies zijn standaard voor iedereen open.
      alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
      alter default privileges in schema public grant all on functions to anon, authenticated, service_role;`);
    const files = readdirSync("supabase/migrations");
    for (const id of EARLIER) {
      const file = files.find((f) => f.startsWith(id))!;
      await db.unsafe(readFileSync(`supabase/migrations/${file}`, "utf8"));
    }
    await db.unsafe(readFileSync("drizzle/migrations/0009_booking_balance.sql", "utf8"));
    await db.unsafe(readFileSync("drizzle/migrations/0011_booking_office_balance.sql", "utf8"));
  }, 60_000);
  afterAll(async () => {
    await db?.end();
    await admin?.unsafe(`drop database if exists ${name} with (force)`);
    await admin?.end();
  });
  beforeEach(async () => {
    await db`truncate contractors, leads, contractor_transactions, booking_charges, booking_office_changes cascade`;
    await db`insert into contractors (id, name, email, telegram_user_id, balance_cents) values
      (${A}, 'Monteur A', ' A@Example.test ', 1, 5000), (${B}, 'Monteur B', 'b@example.test', 2, 5000)`;
  });

  const office = {
    action: "office",
    email: "a@example.test",
    actor: randomUUID(),
    actorLabel: "kantoor@example.test",
    technician: randomUUID(),
  };
  const change = () => ({
    key: randomUUID(),
    account: A,
    before: 5000,
    amount: 5000,
    kind: "credit",
    reason: "Privéreden",
  });
  const manage = (delta?: Row, fields: Row = {}) =>
    one(
      db`select booking_office_balance(${db.json({ ...office, ...fields, ...(delta && { change: delta }) } as Parameters<Sql["json"]>[0])}) as r`,
    );

  it("houdt de registratie privé en staat alleen de server de functie toe", async () => {
    for (const role of ["anon", "authenticated", "service_role"]) {
      expect(
        await db`select has_table_privilege(${role}, 'booking_office_changes','SELECT,INSERT,UPDATE,DELETE') as direct,
        has_function_privilege(${role}, 'booking_office_balance(jsonb)','EXECUTE') as allowed`,
      ).toMatchObject([{ direct: false, allowed: role === "service_role" }]);
    }
    expect(await manage()).toEqual({
      ok: true,
      account: A,
      balance: 5000,
      replay: false,
      history: [],
    });
  });
  it("verwerkt gelijktijdige en vertraagde pogingen één keer en geeft het actuele saldo", async () => {
    const d = change();
    const results = await Promise.all(Array.from({ length: 10 }, () => manage(d)));
    expect(results.filter((x) => x["replay"] === false)).toHaveLength(1);
    expect(results.filter((x) => x["replay"] === true)).toHaveLength(9);
    expect(await charge(randomUUID())).toMatchObject({ ok: true });
    expect(await manage(d)).toMatchObject({
      ok: true,
      replay: true,
      balance: 8000,
      history: [
        { amount: -2000, after: 8000, reason: null, actor: null },
        {
          kind: "credit",
          amount: 5000,
          after: 10000,
          reason: d.reason,
          actor: office.actorLabel,
          at: expect.any(String),
        },
      ],
    });
    expect(
      await db`select actor_id, technician_id, reason from booking_office_changes`,
    ).toMatchObject([
      { actor_id: office.actor, technician_id: office.technician, reason: d.reason },
    ]);
    expect(await db`select note from contractor_transactions where kind='credit'`).toMatchObject([
      { note: "Opwaardering via kantoor" },
    ]);
    for (const patch of [
      { amount: 2000 },
      { reason: "anders" },
      { kind: "correction" },
      { before: 8000 },
    ])
      expect(await manage({ ...d, ...patch })).toEqual({ ok: false });
    for (const fields of [{ actor: randomUUID() }, { technician: randomUUID() }])
      expect(await manage(d, fields)).toEqual({ ok: false });
    expect(await ledger()).toHaveLength(2);
  });
  it("laat één correctie doorgaan en heropent de andere sleutel ook na herstel niet", async () => {
    const a = { ...change(), kind: "correction", amount: -5000 };
    const b = { ...a, key: randomUUID() };
    const [x, y] = await Promise.all([manage(a), manage(b)]);
    expect([x["ok"], y["ok"]].sort()).toEqual([false, true]);
    expect(await balance()).toBe(0);
    expect(await manage({ ...change(), before: 0 })).toMatchObject({ ok: true });
    expect(await manage(x["ok"] ? b : a)).toEqual({ ok: false });
    expect(await balance()).toBe(5000);
    expect(await ledger()).toHaveLength(2);
  });
  it("verliest geen gelijktijdige leadkosten", async () => {
    const [result, fee] = await Promise.all([manage(change()), charge(randomUUID())]);
    expect(fee["ok"]).toBe(true);
    expect(await balance()).toBe(result["ok"] ? 8000 : 3000);
    expect(await ledger()).toHaveLength(result["ok"] ? 2 : 1);
  });
  it("weigert een verkeerd, inactief, test- of dubbel account en een gewijzigde koppeling", async () => {
    expect(await manage({ ...change(), account: B })).toEqual({ ok: false });
    await db`update contractors set is_active=false where id=${A}`;
    expect(await manage(change())).toEqual({ ok: false });
    await db`update contractors set is_active=true,is_test=true where id=${A}`;
    expect(await manage(change())).toEqual({ ok: false });
    await db`update contractors set is_test=false where id=${A}`;
    await db`update contractors set email='a@example.test' where id=${B}`;
    expect(await manage(change())).toEqual({ ok: false });
    await db`update contractors set email='ander@example.test' where id=${A}`;
    expect(await manage(change())).toEqual({ ok: false });
    expect(await ledger()).toHaveLength(0);
    expect(await ledger(B)).toHaveLength(0);
  });
  it("controleert bedragen, reden en negatief eindsaldo ook in de database", async () => {
    for (const patch of [
      { amount: 0 },
      { amount: -1 },
      { amount: -5001, kind: "correction" },
      { amount: 1000000000 },
      { reason: "  " },
      { reason: "x".repeat(201) },
      { kind: "topup" },
    ]) {
      expect(await manage({ ...change(), ...patch })).toEqual({ ok: false });
    }
    expect(await balance()).toBe(5000);
    expect(await ledger()).toHaveLength(0);
  });

  it("draait ook de sleutel en het saldo terug als de registratie mislukt", async () => {
    const d = change();
    await db`alter table contractor_transactions add constraint simulated_failure check (kind <> 'credit')`;
    try {
      await expect(manage(d)).rejects.toMatchObject({ code: "23514" });
      expect(await balance()).toBe(5000);
      expect(await db`select * from booking_office_changes`).toHaveLength(0);
    } finally {
      await db`alter table contractor_transactions drop constraint simulated_failure`;
    }
    expect(await manage(d)).toMatchObject({ ok: true, replay: false, balance: 10000 });
  });

  it("behoudt oude regels en toont maximaal de laatste 50 met de nieuwste bovenaan", async () => {
    await db`insert into contractor_transactions(contractor_id,kind,amount_cents,balance_after_cents,created_at)
      select ${A},'topup',100,100*n,now() - (51-n)*interval '1 minute' from generate_series(1,50) n`;
    const result = await manage(change());
    expect(result["history"]).toHaveLength(50);
    expect((result["history"] as Row[])[0]).toMatchObject({ after: 10000, kind: "credit" });
    expect(await ledger()).toHaveLength(51);
  });

  it("schrijft per sleutel één keer af, legt de transactie vast en boekt één keer terug", async () => {
    const key = randomUUID();
    expect(await charge(key)).toEqual({ ok: true, replay: false, balance_cents: 3000 });
    expect(await charge(key)).toEqual({ ok: true, replay: true, balance_cents: 3000 });
    expect(await reverse(key)).toEqual({ ok: true, refunded_cents: 2000, balance_cents: 5000 });
    expect(await reverse(key)).toEqual({ ok: true, replay: true, refunded_cents: 2000 });
    // Een late afschrijving met dezelfde sleutel gaat niet alsnog door; een nieuwe sleutel wel.
    expect(await charge(key)).toEqual({ ok: false, reason: "closed", closed: true });
    expect(await charge(randomUUID())).toMatchObject({ ok: true, balance_cents: 3000 });
    expect(await ledger()).toEqual([
      { kind: "booking_claim", amount_cents: -2000, balance_after_cents: 3000 },
      { kind: "booking_refund", amount_cents: 2000, balance_after_cents: 5000 },
      { kind: "booking_claim", amount_cents: -2000, balance_after_cents: 3000 },
    ]);
  });

  it("weigert een afschrijving die na het sluiten van de sleutel aankomt", async () => {
    const key = randomUUID();
    expect(await reverse(key)).toEqual({ ok: true, refunded_cents: 0 });
    expect(await charge(key)).toEqual({ ok: false, reason: "closed", closed: true });
    expect(await reverse(key)).toEqual({ ok: true, replay: true, refunded_cents: 0 });
    expect(await balance()).toBe(5000);
  });

  it("weigert zonder iets te veranderen, en een geweigerde sleutel blijft dicht", async () => {
    await db`update contractors set balance_cents = 1999 where id = ${A}`;
    const key = randomUUID();
    expect(await charge(key)).toEqual({
      ok: false,
      reason: "insufficient_balance",
      closed: true,
      balance_cents: 1999,
    });
    await db`update contractors set balance_cents = 9000 where id = ${A}`;
    expect(await charge(key)).toEqual({ ok: false, reason: "closed", closed: true });
    expect(await reverse(key)).toMatchObject({ ok: true, refunded_cents: 0 });
    expect(await charge(randomUUID(), "nobody@example.test")).toEqual({
      ok: false,
      reason: "not_linked",
      closed: true,
    });
    await db`update contractors set is_active = false where id = ${A}`;
    expect(await charge(randomUUID())).toEqual({ ok: false, reason: "inactive", closed: true });
    await db`update contractors set is_active = true, is_test = true where id = ${A}`;
    expect(await charge(randomUUID())).toEqual({
      ok: false,
      reason: "test_contractor",
      closed: true,
    });
    await db`update contractors set is_test = false, email = 'B@example.test' where id = ${A}`;
    expect(await charge(randomUUID(), "b@example.test")).toEqual({
      ok: false,
      reason: "ambiguous",
      closed: true,
    });
    for (const cents of [0, -5, 100_001])
      expect(await charge(randomUUID(), "a@example.test", cents)).toMatchObject({
        reason: "invalid",
      });
    expect(await balance()).toBe(9000);
    expect(await ledger()).toEqual([]);
  });

  it("weigert dezelfde sleutel voor een ander bedrag of een andere monteur", async () => {
    const key = randomUUID();
    await charge(key);
    expect(await charge(key, "a@example.test", 1500)).toEqual({ ok: false, reason: "conflict" });
    expect(await charge(key, "b@example.test")).toEqual({ ok: false, reason: "conflict" });
    expect([await balance(), await balance(B)]).toEqual([3000, 5000]);
  });

  it("keurt een herhaling pas goed als de monteur nog mag, en laat het geld tot het terugboeken staan", async () => {
    const key = randomUUID();
    await charge(key);
    const still = { balance_cents: 3000, ok: true, replay: true };
    for (const [change, reason] of [
      ["is_active = false", "inactive"],
      ["is_test = true", "test_contractor"],
      ["email = 'nieuw@example.test'", "not_linked"],
      ["email = null", "not_linked"],
    ]) {
      await db.unsafe(`update contractors set ${change} where id = '${A}'`);
      // Zonder `closed`: er is nog afgeschreven, dus Booking moet laten terugboeken.
      expect(await charge(key)).toEqual({ ok: false, reason });
      await db`update contractors set is_active = true, is_test = false, email = 'a@example.test' where id = ${A}`;
      expect(await charge(key)).toEqual(still);
    }
    await db`update contractors set email = 'A@example.test ' where id = ${B}`;
    expect(await charge(key)).toEqual({ ok: false, reason: "ambiguous" });
    // Het adres hoort nu bij een ander account dan waar het geld van af is.
    await db`update contractors set email = 'oud@example.test' where id = ${A}`;
    expect(await charge(key)).toEqual({ ok: false, reason: "conflict" });
    expect([await balance(), await balance(B)]).toEqual([3000, 5000]);
    expect(await reverse(key)).toMatchObject({ ok: true, refunded_cents: 2000 });
    expect(await balance()).toBe(5000);
  });

  it("telt het adres na het wachten op de monteur opnieuw, bij een eerste afschrijving en een herhaling", async () => {
    const twin = (tx: postgres.TransactionSql) =>
      tx`insert into contractors (name, email) values ('Dubbel', 'A@example.test')`;
    const swap = async (tx: postgres.TransactionSql) => {
      await tx`update contractors set email = 'oud@example.test' where id = ${A}`;
      await tx`update contractors set email = 'a@example.test' where id = ${B}`;
    };
    const off = (tx: postgres.TransactionSql) =>
      tx`update contractors set is_active = false where id = ${A}`;
    for (const [change, first, repeat] of [
      [twin, { ok: false, reason: "ambiguous", closed: true }, { ok: false, reason: "ambiguous" }],
      // Het adres hoort intussen bij B: een nieuwe sleutel gaat van B af, een oude niet.
      [swap, { ok: true, replay: false, balance_cents: 3000 }, { ok: false, reason: "conflict" }],
      [off, { ok: false, reason: "inactive", closed: true }, { ok: false, reason: "inactive" }],
    ] as const) {
      const key = randomUUID();
      await charge(key);
      let waiting: Promise<Row>[] = [];
      await db.begin(async (tx) => {
        await tx`select 1 from contractors where id = ${A} for update`;
        waiting = [charge(randomUUID()), charge(key)];
        await expect
          .poll(async () => {
            const [row] = await db`select count(*)::int as n from pg_stat_activity
              where datname = ${name} and wait_event_type = 'Lock'`;
            return row!["n"];
          })
          .toBe(2);
        await change(tx);
      });
      expect(await Promise.all(waiting)).toEqual([first, repeat]);
      expect(await balance()).toBe(3000);
      await db`delete from contractors where name = 'Dubbel'`;
      await db`update contractors set email = 'oud@example.test' where id = ${A}`;
      await db`update contractors set email = 'b@example.test' where id = ${B}`;
      await db`update contractors set email = 'a@example.test', is_active = true, balance_cents = 5000 where id = ${A}`;
    }
  });

  it("vraagt bij een herhaling geen nieuw saldo", async () => {
    const key = randomUUID();
    await charge(key);
    await db`update contractors set balance_cents = 0 where id = ${A}`;
    expect(await charge(key)).toEqual({ ok: true, replay: true, balance_cents: 0 });
  });

  it("boekt ook terug naar een monteur die niet meer actief is of een ander adres heeft", async () => {
    const key = randomUUID();
    await charge(key);
    await db`update contractors set is_active = false, email = 'nieuw@example.test' where id = ${A}`;
    expect(await reverse(key)).toMatchObject({ ok: true, refunded_cents: 2000 });
    expect(await balance()).toBe(5000);
    await db`update contractors set is_active = true where id = ${A}`;
    const gone = randomUUID();
    await charge(gone, "nieuw@example.test");
    await db`delete from contractors where id = ${A}`;
    expect(await reverse(gone)).toEqual({ ok: true, refunded_cents: 0 });
  });

  it("schrijft bij veel gelijktijdige aanroepen met één sleutel één keer af", async () => {
    const key = randomUUID();
    const results = await Promise.all(Array.from({ length: 20 }, () => charge(key)));
    expect(results.every((r) => r["ok"] === true)).toBe(true);
    expect(results.filter((r) => r["replay"] === false)).toHaveLength(1);
    expect(await balance()).toBe(3000);
    await Promise.all(Array.from({ length: 20 }, () => reverse(key)));
    expect(await balance()).toBe(5000);
    expect(await ledger()).toHaveLength(2);
  });

  it("laat afschrijven en sluiten tegelijk altijd op nul uitkomen", async () => {
    for (let round = 0; round < 25; round++) {
      const key = randomUUID();
      await Promise.all([charge(key), reverse(key), charge(key)]);
      await reverse(key);
      expect(await balance()).toBe(5000);
    }
  });

  it("komt met gelijktijdige Telegram-claims nooit onder nul", async () => {
    await db`update contractors set balance_cents = 10000 where id = ${A}`;
    const leads =
      await db`insert into leads (customer_name, customer_phone, job_type, price_cents, status, is_urgent)
      select 'Test', '0600000000', 'storing', 2000, 'new', true from generate_series(1, 12) returning id`;
    const results = await Promise.all([
      ...leads.map((lead) => one(db`select claim_lead(${lead["id"]}, 1) as r`)),
      ...Array.from({ length: 12 }, () => charge(randomUUID())),
    ]);
    expect(results.filter((r) => r["ok"] === true)).toHaveLength(5);
    expect(results.filter((r) => r["reason"] === "insufficient_balance")).toHaveLength(19);
    expect(await balance()).toBe(0);
    const rows = await db`select sum(amount_cents)::int as total, min(balance_after_cents) as low,
      count(*) filter (where kind = 'booking_claim')::int as booking from contractor_transactions`;
    expect(rows[0]).toMatchObject({ total: -10000, low: 0 });
  });

  it("geeft per adres saldo en stand, zonder bedrag bij geen of meer treffers", async () => {
    await db`insert into contractors (name, email, balance_cents) values ('C', 'c@example.test', 100), ('C2', 'C@example.test', 200)`;
    await db`update contractors set is_active = false where id = ${B}`;
    const [row] =
      await db`select booking_balances(array['A@example.test','b@example.test','c@example.test','d@example.test']) as r`;
    expect(new Set(row!["r"] as Row[])).toEqual(
      new Set([
        { email: "a@example.test", status: "ok", balance_cents: 5000 },
        { email: "b@example.test", status: "inactive", balance_cents: 5000 },
        { email: "c@example.test", status: "ambiguous" },
        { email: "d@example.test", status: "not_linked" },
      ]),
    );
  });

  it("is niet bereikbaar voor anon en authenticated", async () => {
    for (const role of ["anon", "authenticated"]) {
      for (const query of [
        `select booking_charge('${randomUUID()}', 'a@example.test', 1, 'X')`,
        `select booking_reverse('${randomUUID()}', 'X')`,
        `select booking_balances(array['a@example.test'])`,
        `select * from booking_charges`,
      ])
        await expect(
          db.begin(async (tx) => {
            await tx.unsafe(`set local role ${role}`);
            await tx.unsafe(query);
          }),
        ).rejects.toMatchObject({ code: "42501" });
    }
    await db.begin(async (tx) => {
      await tx.unsafe("set local role service_role");
      await tx`select booking_charge(${randomUUID()}, 'a@example.test', 2000, 'X')`;
    });
    expect(await balance()).toBe(3000);
  });
});
