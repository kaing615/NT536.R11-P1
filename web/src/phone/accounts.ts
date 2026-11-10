import type { SipAccount } from "./types";
import { DEFAULT_PHONE_CONFIG } from "./types";
import { errPoolExhausted } from "./errors-vi";

export interface LeaseHandle {
  account: SipAccount;
  leaseId: string | null;
  release: () => Promise<void>;
  heartbeat: () => Promise<void>;
}

/** Chọn ngẫu nhiên từ public/accounts.json (mức tối thiểu). */
export async function pickRandomAccount(): Promise<SipAccount> {
  const res = await fetch("/accounts.json", { cache: "no-store" });
  if (!res.ok) throw new Error("Không tải được accounts.json");
  const data = (await res.json()) as { accounts: SipAccount[] };
  if (!data.accounts?.length) throw new Error("Pool tài khoản trống");
  return data.accounts[Math.floor(Math.random() * data.accounts.length)];
}

/** Lease backend (mức nâng cao); fallback random nếu lỗi mạng. */
export async function acquireAccount(clientId: string): Promise<LeaseHandle> {
  const cfg = DEFAULT_PHONE_CONFIG;
  if (cfg.leaseUrl) {
    try {
      const headers: Record<string, string> = { "content-type": "application/json" };
      if (cfg.leaseToken) headers.authorization = `Bearer ${cfg.leaseToken}`;
      const res = await fetch(`${cfg.leaseUrl.replace(/\/$/, "")}/lease`, {
        method: "POST",
        headers,
        body: JSON.stringify({ clientId }),
      });
      const body = await res.json();
      if (res.status === 503) throw new Error(body.message || errPoolExhausted());
      if (!res.ok) throw new Error(body.message || `lease HTTP ${res.status}`);
      const leaseId = body.leaseId as string;
      const account = body.account as SipAccount;
      let hbTimer: number | undefined;
      const heartbeat = async () => {
        await fetch(`${cfg.leaseUrl.replace(/\/$/, "")}/lease/heartbeat`, {
          method: "POST",
          headers,
          body: JSON.stringify({ leaseId }),
        });
      };
      hbTimer = window.setInterval(() => {
        void heartbeat().catch(() => undefined);
      }, 30_000);
      const release = async () => {
        if (hbTimer) window.clearInterval(hbTimer);
        await fetch(`${cfg.leaseUrl.replace(/\/$/, "")}/lease/release`, {
          method: "POST",
          headers,
          body: JSON.stringify({ leaseId }),
        }).catch(() => undefined);
      };
      window.addEventListener("pagehide", () => {
        void release();
      });
      return { account, leaseId, release, heartbeat };
    } catch (e) {
      console.warn("[lease] fallback random", e);
    }
  }
  const account = await pickRandomAccount();
  return {
    account,
    leaseId: null,
    release: async () => undefined,
    heartbeat: async () => undefined,
  };
}
