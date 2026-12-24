import { TRANSACTION_LABEL } from "./contractor-ledger";
import { checkout, paymentsEnv } from "./topup.server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export async function wallet(email: string, purchase?: { euros: 100 | 200; key: string }) {
  const { data: account, error } = await supabaseAdmin
    .from("contractors")
    .select("id,name,email,telegram_user_id")
    .ilike("email", email.replace(/[\\_%]/g, "\\$&"))
    .eq("is_active", true)
    .eq("is_test", false)
    .maybeSingle();
  if (error || !account || account.email?.toLowerCase() !== email.toLowerCase())
    return { ok: false };
  if (purchase) {
    if (paymentsEnv() !== "live" || process.env["BOOKING_TOPUP_ENABLED"] !== "true")
      return { ok: false };
    const url = await checkout(account, purchase.euros, account.telegram_user_id, purchase.key);
    return url ? { ok: true, url } : { ok: false };
  }
  const { data, error: failed } = await supabaseAdmin
    .from("contractor_transactions")
    .select("created_at,kind,amount_cents,balance_after_cents")
    .eq("contractor_id", account.id)
    .order("created_at", { ascending: false })
    .limit(100);
  if (failed) return { ok: false };
  return {
    ok: true,
    transactions: data.map((x) => ({
      date: x.created_at,
      label: TRANSACTION_LABEL[x.kind] ?? "Mutatie",
      amount: x.amount_cents,
      balance: x.balance_after_cents,
    })),
  };
}
