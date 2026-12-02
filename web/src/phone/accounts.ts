import type { SipAccount } from "./types";
import { DEFAULT_PHONE_CONFIG } from "./types";
import { errPoolExhausted } from "./errors-vi";
import { assetUrl } from "@/engine/assets";

export interface LeaseHandle {
  account: SipAccount;
  leaseId: string | null;
  release: () => Promise<void>;
  heartbeat: () => Promise<void>;
}

/** Chọn ngẫu nhiên từ public/accounts.json (mức tối thiểu). */
export async function pickRandomAccount(): Promise<SipAccount> {
  const res = await fetch(assetUrl("/accounts.json"), { cache: "no-store" });
  if (!res.ok) throw new Error("Không tải được accounts.json");
  const data = (await res.json()) as { accounts: SipAccount[] };
  if (!data.accounts?.length) throw new Error("Pool tài khoản trống");
  return data.accounts[Math.floor(Math.random() * data.accounts.length)];
}

/** Configured lease server owns allocation; failures must not bypass its pool. */
export async function acquireAccount(clientId: string, onLost?: () => void): Promise<LeaseHandle> {
  const cfg = DEFAULT_PHONE_CONFIG;
  if (cfg.leaseUrl) {
    const headers: Record<string, string> = { "content-type": "application/json" };
    if (cfg.leaseToken) headers.authorization = `Bearer ${cfg.leaseToken}`;
    const res = await fetch(`${cfg.leaseUrl.replace(/\/$/, "")}/lease`, {
      method: "POST",
      headers,
      body: JSON.stringify({ clientId }),
      signal: AbortSignal.timeout(5000),
    });
    const body = await res.json();
    if (res.status === 503) throw new Error(body.message || errPoolExhausted());
    if (!res.ok) throw new Error(body.message || `lease HTTP ${res.status}`);
    const leaseId = body.leaseId as string;
    const account = body.account as SipAccount;
    let released = false;
    const heartbeat = async () => {
      const response = await fetch(`${cfg.leaseUrl.replace(/\/$/, "")}/lease/heartbeat`, {
        method: "POST",
        headers,
        body: JSON.stringify({ leaseId }),
        signal: AbortSignal.timeout(5000),
      });
      if (!response.ok) throw new Error(`lease heartbeat HTTP ${response.status}`);
    };
    const hbTimer = window.setInterval(() => {
      void heartbeat().catch(() => {
        if (released) return;
        void release();
        onLost?.();
      });
    }, 30_000);
    const release = async () => {
      if (released) return;
      released = true;
      window.clearInterval(hbTimer);
      window.removeEventListener("pagehide", onPageHide);
      await fetch(`${cfg.leaseUrl.replace(/\/$/, "")}/lease/release`, {
        method: "POST",
        headers,
        body: JSON.stringify({ leaseId }),
        keepalive: true,
        signal: AbortSignal.timeout(5000),
      }).catch(() => undefined);
    };
    const onPageHide = () => {
      void release();
    };
    window.addEventListener("pagehide", onPageHide, { once: true });
    return { account, leaseId, release, heartbeat };
  }
  const account = await pickRandomAccount();
  return {
    account,
    leaseId: null,
    release: async () => undefined,
    heartbeat: async () => undefined,
  };
}
