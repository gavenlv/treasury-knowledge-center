import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, Eye, EyeOff, KeyRound, Mail, ShieldCheck, Sparkles } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { ApiError } from '../lib/api'
import { InlineError } from '../components/Ui'
import { useI18n } from '../i18n'

const demoAccounts = [
  { label: 'Learner', email: 'jordan.lee@treasury.example', password: 'Learner#2026' },
  { label: 'Publisher', email: 'publisher@treasury.example', password: 'Publisher#2026' },
  { label: 'Admin', email: 'admin@treasury.example', password: 'Admin#2026' },
]

export function LoginPage() {
  const { t } = useI18n()
  const { login, user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('jordan.lee@treasury.example')
  const [password, setPassword] = useState('Learner#2026')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const from = (location.state as { from?: string } | null)?.from ?? '/'

  if (user) {
    return <Navigate to={from} replace />
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      const signedIn = await login(email.trim(), password)
      const destination = from === '/' && signedIn.role === 'PUBLISHER' ? '/studio' : from
      navigate(destination, { replace: true })
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('Unable to sign in right now.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <section className="hero-panel relative hidden flex-col justify-between p-12 lg:flex">
        <div className="relative z-10">
          <Link to="/" className="flex items-center gap-3">
            <div className="grid size-11 place-items-center rounded-xl panel-chip text-sm font-extrabold backdrop-blur">
              TK
            </div>
            <div>
              <div className="text-sm font-semibold">{t('Treasury')}</div>
              <div className="text-[0.6rem] uppercase tracking-[0.24em] panel-faint">{t('Knowledge Center')}</div>
            </div>
          </Link>
        </div>

        <div className="relative z-10 max-w-xl">
          <div className="eyebrow panel-faint">{t('Delivery-based learning')}</div>
          <h1 className="mt-4 text-5xl font-semibold leading-[1.05] tracking-tight xl:text-6xl">
            {t('Knowledge that')}
            <br />
            <span className="display-accent text-[color:var(--tkc-panel-accent)]">{t('compounds.')}</span>
          </h1>
          <p className="mt-6 max-w-md text-[0.95rem] leading-relaxed panel-muted">
            {t(
              'Learn from our own experts, practise every concept immediately, and prove it with versioned internal certifications.',
            )}
          </p>

          <div className="mt-10 space-y-4">
            {[
              ['Expert video, summarised', 'Business knowledge curated with Treasury, Risk and Finance.'],
              ['Learn → practise → certify', 'Every lesson has a knowledge check. No passive reading.'],
              ['Badges with real governance', 'Versioned certifications that expire and renew.'],
            ].map(([title, description]) => (
              <div key={title} className="flex gap-3.5">
                <div className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full panel-chip">
                  <Sparkles className="size-3 text-[color:var(--tkc-panel-accent)]" strokeWidth={2} />
                </div>
                <div>
                  <div className="text-sm font-semibold panel-ink">{t(title)}</div>
                  <div className="mt-0.5 text-[0.8rem] panel-faint">{t(description)}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-8 border-t panel-line pt-6 panel-faint">
          <div>
            <div className="text-2xl font-semibold panel-ink">3</div>
            <div className="text-[0.65rem] uppercase tracking-[0.16em]">{t('Learning tracks')}</div>
          </div>
          <div>
            <div className="text-2xl font-semibold panel-ink">6</div>
            <div className="text-[0.65rem] uppercase tracking-[0.16em]">{t('Active certifications')}</div>
          </div>
          <div>
            <div className="text-2xl font-semibold panel-ink">40+</div>
            <div className="text-[0.65rem] uppercase tracking-[0.16em]">{t('Knowledge checks')}</div>
          </div>
        </div>
      </section>

      <section className="flex items-center justify-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-brand to-[#00b598] text-xs font-extrabold text-white">
              TK
            </div>
            <div className="text-sm font-semibold">{t('Treasury Knowledge Center')}</div>
          </div>

          <div className="eyebrow">{t('Welcome back')}</div>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight">{t('Sign in to continue')}</h2>
          <p className="mt-2 text-sm text-muted">
            {t('Use your internal directory credentials. New here? Ask your team lead for an invite.')}
          </p>

          <form className="mt-8 space-y-5" onSubmit={submit}>
            <div>
              <label className="label" htmlFor="email">
                {t('Work email')}
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted/70" />
                <input
                  id="email"
                  className="input pl-10"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder={t('you@treasury.example')}
                  required
                />
              </div>
            </div>

            <div>
              <label className="label" htmlFor="password">
                {t('Password')}
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted/70" />
                <input
                  id="password"
                  className="input px-10"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted/70 hover:text-ink"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? t('Hide password') : t('Show password')}
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>

            <InlineError message={error} />

            <button className="btn btn-brand w-full py-3.5" type="submit" disabled={submitting}>
              {submitting ? t('Signing in…') : t('Enter the knowledge center')}
              {!submitting && <ArrowRight className="size-4" />}
            </button>
          </form>

          <div className="mt-9">
            <div className="flex items-center gap-3 text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-muted">
              <span className="h-px flex-1 bg-line" />
              {t('Demo accounts')}
              <span className="h-px flex-1 bg-line" />
            </div>
            <div className="mt-4 grid gap-2 sm:grid-cols-3">
              {demoAccounts.map((account) => (
                <button
                  key={account.label}
                  type="button"
                  onClick={() => {
                    setEmail(account.email)
                    setPassword(account.password)
                    setError(null)
                  }}
                  className="rounded-xl border border-line bg-surface px-3.5 py-3 text-left transition hover:border-line-strong hover:bg-surface-raised"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[0.7rem] font-bold uppercase tracking-[0.14em] text-muted">
                      {t(account.label)}
                    </span>
                    <ShieldCheck className="size-3.5 text-mint" />
                  </div>
                  <div className="mt-1.5 truncate text-xs font-medium text-ink">{account.email}</div>
                  <div className="mt-0.5 text-[0.68rem] text-muted">{account.password}</div>
                </button>
              ))}
            </div>
            <p className="mt-4 text-center text-[0.68rem] leading-relaxed text-muted/80">
              {t('Demo data is seeded locally. Replace with corporate SSO / OIDC before production rollout.')}
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
