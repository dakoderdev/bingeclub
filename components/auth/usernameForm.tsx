"use client";
import { useTranslations } from "@/utils/i18n/client";
import { useState } from "react";
import { RefreshCw } from "lucide-react";
import { run, type FailReason } from "@/utils/data/run";
import { saveUsername } from "@/utils/data/username";
import { USERNAME_MAX, USERNAME_RULES, randomUsername } from "@/utils/username";
import ActionError from "@/components/ui/actionError";

type Props = { initial: string; submitLabel: string; suggest?: boolean; onSaved: () => void; onCancel?: () => void };

export default function UsernameForm({ initial, submitLabel, suggest = false, onSaved, onCancel }: Props) {
  const t = useTranslations();
  const [username, setUsername] = useState(initial);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<FailReason | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPending(true);
    const result = await run(() => saveUsername(username));
    setPending(false);
    setError(result.ok ? null : result.reason);
    if (result.ok) onSaved();
  };

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col items-stretch gap-3 w-full max-w-xs">
      <div className="flex items-center gap-2">
        <input
          type="text"
          aria-label={t("Username")}
          value={username}
          required
          minLength={3}
          maxLength={USERNAME_MAX}
          pattern="[a-z0-9_]+"
          title={t(USERNAME_RULES)}
          autoCapitalize="none"
          autoComplete="off"
          spellCheck={false}
          onChange={(e) => setUsername(e.target.value.toLowerCase())}
          className="min-w-0 flex-1 bg-white/5 border border-white/10 rounded-full px-4 py-2.5 text-sm text-white outline-none focus:border-white/30 transition-colors"
        />
        {suggest && (
          <button type="button" aria-label={t("Suggest another name")} onClick={() => setUsername(randomUsername())} className="shrink-0 rounded-full border border-white/15 p-2.5 text-white/70 hover:text-white hover:border-white/30 transition-colors">
            <RefreshCw size={16} />
          </button>
        )}
      </div>
      <p className="text-xs text-white/45">{t(USERNAME_RULES)}</p>
      <div className="flex gap-2 text-sm">
        <button type="submit" disabled={pending} className="flex-1 bg-solid hover:bg-white text-black font-medium py-2 px-5 rounded-full transition-colors disabled:opacity-50">
          {pending ? t("Saving...") : submitLabel}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="rounded-full border border-white/15 px-4 py-2 text-white/80 hover:border-white/30 hover:text-white transition-colors">
            {t("Cancel")}
          </button>
        )}
      </div>
      <ActionError reason={error} signedOutText={t("to choose a username.")} />
    </form>
  );
}
