import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { exams } from './locales/exams'
import { examsCerts } from './locales/exams-certs'
import { examsRun } from './locales/exams-run'
import { learn } from './locales/learn'
import { lesson } from './locales/lesson'
import { org } from './locales/org'
import { shell } from './locales/shell'
import { studio } from './locales/studio'

export type Lang = 'en' | 'zh'

const STORAGE_KEY = 'tkc.lang'
const dictionaries: Record<Lang, Record<string, string>> = {
  en: {},
  zh: { ...shell, ...learn, ...exams, ...examsCerts, ...examsRun, ...org, ...lesson, ...studio },
}

interface I18nValue {
  lang: Lang
  setLang: (lang: Lang) => void
  toggleLang: () => void
  /** Translate an English source string into the active language. */
  t: (source: string, params?: Record<string, string | number>) => string
  /** Pick the active-language value from an English/Chinese pair, falling back to English. */
  pick: (en?: string | null, zh?: string | null) => string
}

const I18nContext = createContext<I18nValue | null>(null)

function readInitialLang(): Lang {
  if (typeof window === 'undefined') return 'en'
  const stored = window.localStorage.getItem(STORAGE_KEY)
  return stored === 'zh' ? 'zh' : 'en'
}

function interpolate(value: string, params?: Record<string, string | number>): string {
  if (!params) return value
  return value.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in params ? String(params[key]) : match,
  )
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(readInitialLang)
  // Sync the document language before children render so locale-aware formatting (dates, numbers)
  // uses the new language in the same render pass.
  const documentLang = lang === 'zh' ? 'zh-CN' : 'en'
  if (typeof document !== 'undefined' && document.documentElement.lang !== documentLang) {
    document.documentElement.lang = documentLang
  }

  useEffect(() => {
    document.title = lang === 'zh' ? '资金知识中心' : 'Treasury Knowledge Center'
  }, [lang])

  const setLang = useCallback((next: Lang) => {
    setLangState(next)
    window.localStorage.setItem(STORAGE_KEY, next)
  }, [])

  const value = useMemo<I18nValue>(() => {
    const t = (source: string, params?: Record<string, string | number>) => {
      const translated = lang === 'zh' ? dictionaries.zh[source] ?? source : source
      return interpolate(translated, params)
    }
    const pick = (en?: string | null, zh?: string | null) =>
      (lang === 'zh' ? zh ?? en : en ?? zh) ?? ''
    return {
      lang,
      setLang,
      toggleLang: () => setLang(lang === 'en' ? 'zh' : 'en'),
      t,
      pick,
    }
  }, [lang, setLang])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n(): I18nValue {
  const value = useContext(I18nContext)
  if (!value) {
    throw new Error('useI18n must be used inside I18nProvider')
  }
  return value
}
