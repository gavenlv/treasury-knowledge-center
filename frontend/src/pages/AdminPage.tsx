import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  AlertTriangle,
  BadgeCheck,
  Building2,
  ClipboardCheck,
  RefreshCw,
  ShieldCheck,
  Target,
  Users,
} from 'lucide-react'
import { api } from '../lib/api'
import { cn, formatDate, formatDateTime, initialsColor } from '../lib/ui'
import { EmptyState, SectionHeading, Stat } from '../components/Ui'
import { useI18n } from '../i18n'

export function AdminPage() {
  const { t, pick } = useI18n()
  const [department, setDepartment] = useState('')
  const stats = useQuery({
    queryKey: ['admin-stats', department],
    queryFn: () => api.admin.stats(department || undefined),
  })

  if (stats.isLoading) {
    return (
      <div className="space-y-5">
        <div className="skeleton h-24" />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="skeleton h-24" />
          ))}
        </div>
        <div className="skeleton h-72" />
      </div>
    )
  }

  if (stats.isError || !stats.data) {
    return (
      <EmptyState
        title={t('Insights unavailable')}
        description={t('The reporting service could not be reached. Refresh the page to try again.')}
      />
    )
  }

  const data = stats.data
  const kpis = data.kpis

  return (
    <div className="space-y-7">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="eyebrow">{t('Organisation insights')}</div>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-[2.4rem]">{t('Certification coverage')}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            {t('Track certification coverage, pass rates and expiring credentials across departments and teams.')}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="department" className="text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-muted">
            {t('Department')}
          </label>
          <select
            id="department"
            className="input min-w-[180px]"
            value={department}
            onChange={(event) => setDepartment(event.target.value)}
          >
            <option value="">{t('All departments')}</option>
            {data.departments.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => void stats.refetch()}
            disabled={stats.isFetching}
            aria-label={t('Refresh insights')}
          >
            <RefreshCw className={cn('size-3.5', stats.isFetching && 'animate-spin')} />
          </button>
        </div>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Stat label={t('Learners')} value={kpis.learners} hint={t('In scope')} icon={Users} />
        <Stat label={t('Certified learners')} value={kpis.certifiedLearners} hint={t('At least one active badge')} icon={BadgeCheck} />
        <Stat label={t('Active badges')} value={kpis.activeBadges} hint={t('Currently valid')} icon={ShieldCheck} />
        <Stat
          label={t('Pass rate')}
          value={`${kpis.passRate}%`}
          hint={t('{count} submitted attempts', { count: kpis.totalAttempts })}
          icon={Target}
        />
        <Stat label={t('Expiring within 90 days')} value={kpis.expiringSoon} hint={t('Renewal conversations due')} icon={AlertTriangle} />
        <Stat
          label={t('Departments')}
          value={data.departmentFilter ? data.departmentFilter : data.departments.length}
          hint={data.departmentFilter ? t('Filtered view') : t('With enrolled learners')}
          icon={Building2}
        />
      </div>

      <section>
        <SectionHeading
          eyebrow={t('Coverage by group')}
          title={t('Departments & teams')}
          description={t('Certified counts reflect learners holding at least one active badge.')}
        />
        {data.groups.length === 0 ? (
          <EmptyState title={t('No groups in this view')} description={t('Try selecting a different department.')} />
        ) : (
          <div className="card overflow-hidden">
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{t('Department')}</th>
                    <th>{t('Team')}</th>
                    <th className="text-right">{t('Learners')}</th>
                    <th className="text-right">{t('Certified')}</th>
                    <th className="text-right">{t('Badges')}</th>
                    <th className="text-right">{t('Attempts')}</th>
                    <th className="text-right">{t('Pass rate')}</th>
                    <th className="text-right">{t('Expiring')}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.groups.map((row) => {
                    const coverage = row.learners ? Math.round((row.certified / row.learners) * 100) : 0
                    return (
                      <tr key={`${row.department}-${row.team}`}>
                        <td className="font-semibold">{row.department}</td>
                        <td className="text-muted">{row.team}</td>
                        <td className="text-right tabular-nums">{row.learners}</td>
                        <td className="text-right tabular-nums">
                          {row.certified}
                          <span className="ml-1 text-[0.65rem] text-muted">({coverage}%)</span>
                        </td>
                        <td className="text-right tabular-nums">{row.badges}</td>
                        <td className="text-right tabular-nums">{row.attempts}</td>
                        <td className="text-right tabular-nums">{row.passRate}%</td>
                        <td className="text-right tabular-nums">
                          {row.expiring > 0 ? <span className="text-gold">{row.expiring}</span> : '—'}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section>
          <SectionHeading eyebrow={t('Catalogue')} title={t('Certification performance')} />
          <div className="card overflow-hidden">
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{t('Certification')}</th>
                    <th>{t('Version')}</th>
                    <th className="text-right">{t('Issued')}</th>
                    <th className="text-right">{t('Attempts')}</th>
                    <th className="text-right">{t('Pass rate')}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.certifications.map((row) => (
                    <tr key={row.id}>
                      <td>
                        <div className="font-semibold">{pick(row.title, row.titleZh)}</div>
                        <div className="text-[0.68rem] text-muted">{row.code}</div>
                      </td>
                      <td>
                        <span className={cn('chip', row.active ? 'chip-brand' : '')}>v{row.version}</span>
                      </td>
                      <td className="text-right tabular-nums">{row.issued}</td>
                      <td className="text-right tabular-nums">{row.attempts}</td>
                      <td className="text-right tabular-nums">{row.passRate}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section>
          <SectionHeading eyebrow={t('Risk')} title={t('Expiring credentials')} />
          {data.expiringSoon.length === 0 ? (
            <EmptyState
              title={t('Nothing expiring soon')}
              description={t('No credentials expire within the next 90 days.')}
            />
          ) : (
            <div className="card overflow-hidden">
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>{t('Learner')}</th>
                      <th>{t('Certification')}</th>
                      <th className="text-right">{t('Expires')}</th>
                      <th className="text-right">{t('Days left')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.expiringSoon.map((row) => (
                      <tr key={`${row.userName}-${row.certificationTitle}-${row.version}`}>
                        <td>
                          <div className="flex items-center gap-2">
                            <span
                              className="grid size-7 shrink-0 place-items-center rounded-full text-[0.6rem] font-bold text-white"
                              style={{ background: initialsColor(row.userName) }}
                            >
                              {row.userName
                                .split(' ')
                                .slice(0, 2)
                                .map((part) => part[0])
                                .join('')}
                            </span>
                            <div>
                              <div className="font-semibold">{row.userName}</div>
                              <div className="text-[0.66rem] text-muted">
                                {row.team} · {row.department}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="font-medium">{pick(row.certificationTitle, row.certificationTitleZh)}</div>
                          <div className="text-[0.66rem] text-muted">v{row.version}</div>
                        </td>
                        <td className="text-right text-[0.75rem] text-muted">{formatDate(row.expiresAt)}</td>
                        <td className="text-right">
                          <span
                            className={cn(
                              'chip',
                              row.daysLeft <= 30 ? 'chip-rose' : row.daysLeft <= 60 ? 'chip-gold' : '',
                            )}
                          >
                            {t('{count}d', { count: row.daysLeft })}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      </div>

      <section>
        <SectionHeading
          eyebrow={t('Recent activity')}
          title={t('Latest exam attempts')}
          action={
            <span className="inline-flex items-center gap-1.5 text-[0.7rem] text-muted">
              <ClipboardCheck className="size-3.5" /> {t('{count} shown', { count: data.recentAttempts.length })}
            </span>
          }
        />
        {data.recentAttempts.length === 0 ? (
          <EmptyState title={t('No attempts yet')} description={t('Submitted exams will appear here.')} />
        ) : (
          <div className="card overflow-hidden">
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{t('Learner')}</th>
                    <th>{t('Certification')}</th>
                    <th className="text-right">{t('Score')}</th>
                    <th>{t('Outcome')}</th>
                    <th className="text-right">{t('Submitted')}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentAttempts.map((row) => (
                    <tr key={row.id}>
                      <td>
                        <div className="font-semibold">{row.userName}</div>
                        <div className="text-[0.66rem] text-muted">
                          {row.team} · {row.department}
                        </div>
                      </td>
                      <td>
                        <div className="font-medium">{pick(row.certificationTitle, row.certificationTitleZh)}</div>
                        <div className="text-[0.66rem] text-muted">v{row.version}</div>
                      </td>
                      <td className="text-right font-semibold tabular-nums">{row.score}%</td>
                      <td>
                        <span className={cn('chip', row.passed ? 'chip-mint' : 'chip-rose')}>
                          {row.passed ? t('Passed') : t('Not passed')}
                        </span>
                      </td>
                      <td className="text-right text-[0.72rem] text-muted">{formatDateTime(row.submittedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
