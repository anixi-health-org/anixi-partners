import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { QRCodeSVG } from 'qrcode.react';
import { FormError } from '../../components/Feedback';
import { confirmMfaSetup, disableMfa, fetchMfaStatus, startMfaSetup } from '../../services/mfa';

/** Two-step sign-in for the signed-in person (not the organisation). */
export function TwoStepCard() {
  const queryClient = useQueryClient();
  const status = useQuery({ queryKey: ['mfa-status'], queryFn: fetchMfaStatus });
  const [code, setCode] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const refresh = () => void queryClient.invalidateQueries({ queryKey: ['mfa-status'] });

  const setup = useMutation({ mutationFn: startMfaSetup, onSuccess: () => setCode('') });
  const confirm = useMutation({
    mutationFn: () => confirmMfaSetup(code),
    onSuccess: (result) => {
      setRecoveryCodes(result.recoveryCodes);
      setCode('');
      setup.reset();
      refresh();
    },
  });
  const turnOff = useMutation({
    mutationFn: () => disableMfa(code),
    onSuccess: () => {
      setCode('');
      setRecoveryCodes([]);
      refresh();
    },
  });

  const data = status.data;
  return (
    <section className="card" aria-labelledby="two-step-heading">
      <h2 id="two-step-heading" className="mb-1 text-lg font-semibold">
        Two-step sign-in
      </h2>
      <p className="mb-3 text-sm text-anixi-muted">
        After your password, Anixi asks for a code from an authenticator app on your phone.
      </p>
      <FormError error={setup.error || confirm.error || turnOff.error} />
      {!data ? null : !data.canEnrol ? (
        <p className="text-sm text-anixi-muted">Not available for this account yet.</p>
      ) : data.enabled ? (
        <div className="space-y-2">
          <p className="text-sm">On. {data.recoveryCodesLeft} recovery codes left.</p>
          <input
            className="input"
            aria-label="Current code or a recovery code"
            placeholder="Code to turn it off"
            autoComplete="one-time-code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
          <button className="btn-secondary" type="button" disabled={!code.trim() || turnOff.isPending} onClick={() => turnOff.mutate()}>
            Turn off
          </button>
        </div>
      ) : setup.data ? (
        <div className="space-y-3">
          <QRCodeSVG value={setup.data.otpauthUri} size={168} aria-label="Scan with your authenticator app" />
          <p className="text-xs text-anixi-muted">
            Cannot scan? Enter this key: <code>{setup.data.secret.replace(/(.{4})/g, '$1 ').trim()}</code>
          </p>
          <input
            className="input"
            inputMode="numeric"
            autoComplete="one-time-code"
            aria-label="6-digit code from the app"
            placeholder="6-digit code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
          <button className="btn-primary" type="button" disabled={!code.trim() || confirm.isPending} onClick={() => confirm.mutate()}>
            Turn on
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          {data.required ? <p className="text-sm">Your role must use two-step sign-in.</p> : null}
          <button className="btn-primary" type="button" disabled={setup.isPending} onClick={() => setup.mutate()}>
            Set up
          </button>
        </div>
      )}
      {recoveryCodes.length ? (
        <div className="mt-4 rounded-lg bg-amber-50 p-3 text-sm">
          <p className="mb-2">
            <strong>Recovery codes.</strong> Each works once if you lose your phone. They are shown only now.
          </p>
          <ul className="grid grid-cols-2 gap-1 font-mono">
            {recoveryCodes.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
