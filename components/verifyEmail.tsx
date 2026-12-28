"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "@/utils/i18n/client";
import { sendEmailCode, signInWithPassword, verifyEmailCode } from "@/utils/auth/client";

/** The step between signing up or logging in and getting in: typing the emailed code. */
export default function VerifyEmail({ email, password, next }: { email: string; password: string; /** Where to go once signed in. */ next: string }) {
  const t = useTranslations();
  const router = useRouter();
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSent(false);

    const verified = await verifyEmailCode(email, code.trim());
    const failure = verified.error ?? (verified.signedIn ? null : (await signInWithPassword(email, password)).error);
    if (failure) {
      setError(failure);
      setLoading(false);
      return;
    }
    router.push(next);
    router.refresh();
  };

  const handleResend = async () => {
    setError(null);
    setSent(false);
    const failure = await sendEmailCode(email);
    setError(failure);
    setSent(failure === null);
  };

  return (
    <div className="flex flex-col items-stretch gap-8 w-full max-w-xs">
      <div className="flex flex-col w-full items-stretch gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">{t("Check your email")}</h1>
        <p className="text-white/50 text-sm">{t("Enter the code we sent to {0}. It can take a minute, and it may land in spam.", email)}</p>
      </div>

      {error && <p role="alert" className="text-red-400 text-sm">{t(error)}</p>}
      {sent && <p role="status" className="text-white/70 text-sm">{t("We sent a new code.")}</p>}

      <form onSubmit={(e) => void handleVerify(e)} className="flex flex-col items-stretch w-full gap-3">
        <input type="text" inputMode="numeric" autoComplete="one-time-code" aria-label={t("Verification code")} placeholder={t("Verification code")} value={code} required onChange={(e) => setCode(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-full px-4 py-2.5 text-sm text-white placeholder:text-white/30 outline-none focus:border-white/30 transition-colors" />
        <button disabled={loading} className="w-full bg-solid hover:bg-white text-black font-medium py-2.5 px-6 rounded-full text-sm transition-colors disabled:opacity-50">
          {loading ? t("Verifying...") : t("Verify email")}
        </button>
      </form>

      <button type="button" onClick={() => void handleResend()} className="text-sm text-white/70 hover:text-white hover:underline">
        {t("Send a new code")}
      </button>
    </div>
  );
}
