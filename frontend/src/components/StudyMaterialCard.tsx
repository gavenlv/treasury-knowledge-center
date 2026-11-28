import { BookOpen, ExternalLink } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { LearningSource } from '../lib/types'
import { useI18n } from '../i18n'

interface StudyMaterialCardProps {
  source?: LearningSource | null
}

/** Links an exam question back to the lesson (or module) that teaches the topic. */
export function StudyMaterialCard({ source }: StudyMaterialCardProps) {
  const { t, pick } = useI18n()
  if (!source?.lessonId && !source?.moduleId) {
    return null
  }
  const title =
    pick(source.lessonTitle, source.lessonTitleZh) || pick(source.moduleTitle, source.moduleTitleZh)
  const moduleTitle = pick(source.moduleTitle, source.moduleTitleZh)
  const href = source.lessonId ? `/lessons/${source.lessonId}` : `/modules/${source.moduleId}`

  return (
    <div className="card p-5">
      <div className="eyebrow flex items-center gap-1.5">
        <BookOpen className="size-3.5" /> {t('Study material')}
      </div>
      <p className="mt-2 text-[0.82rem] font-semibold leading-snug">{title}</p>
      {source.lessonId && moduleTitle && (
        <p className="mt-0.5 text-[0.7rem] text-muted">{moduleTitle}</p>
      )}
      <Link to={href} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm mt-3 w-full">
        {source.lessonId ? t('Open lesson') : t('Open module')}
        <ExternalLink className="size-3.5" />
      </Link>
      <p className="mt-2 text-[0.65rem] leading-relaxed text-muted">
        {t('Opens in a new tab so your timer keeps running.')}
      </p>
    </div>
  )
}
