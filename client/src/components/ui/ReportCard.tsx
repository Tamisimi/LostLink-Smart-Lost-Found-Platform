import { Link } from 'react-router-dom'
import {
  Briefcase,
  Calendar,
  FileText,
  Heart,
  MapPin,
  Package,
  Shirt,
  Smartphone,
  Tag,
  Watch,
} from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import type { Report } from '@/types/api'

function CategoryArtwork({ slug, name }: { slug: string; name: string }) {
  const styles: Record<string, { bg: string; iconColor: string; Icon: typeof Package }> = {
    electronics: {
      bg: 'from-blue-100/80 via-indigo-50 to-sky-100 dark:from-blue-950/80 dark:via-indigo-950/60 dark:to-slate-900',
      iconColor: 'text-blue-600 dark:text-blue-400',
      Icon: Smartphone,
    },
    documents: {
      bg: 'from-amber-100/70 via-orange-50 to-yellow-100 dark:from-amber-950/70 dark:via-orange-950/50 dark:to-slate-900',
      iconColor: 'text-amber-600 dark:text-amber-400',
      Icon: FileText,
    },
    'bags-wallets': {
      bg: 'from-violet-100/80 via-purple-50 to-indigo-100 dark:from-violet-950/80 dark:via-purple-950/50 dark:to-slate-900',
      iconColor: 'text-violet-600 dark:text-violet-400',
      Icon: Briefcase,
    },
    clothing: {
      bg: 'from-teal-100/80 via-emerald-50 to-cyan-100 dark:from-teal-950/80 dark:via-emerald-950/50 dark:to-slate-900',
      iconColor: 'text-teal-600 dark:text-teal-400',
      Icon: Shirt,
    },
    accessories: {
      bg: 'from-slate-200/70 via-blue-50 to-indigo-100 dark:from-slate-800 dark:via-indigo-950/60 dark:to-slate-900',
      iconColor: 'text-indigo-600 dark:text-indigo-400',
      Icon: Watch,
    },
    pets: {
      bg: 'from-rose-100/80 via-orange-50 to-amber-100 dark:from-rose-950/80 dark:via-orange-950/50 dark:to-slate-900',
      iconColor: 'text-rose-600 dark:text-rose-400',
      Icon: Heart,
    },
  }

  const config = styles[slug] || {
    bg: 'from-slate-100 via-slate-50 to-blue-50 dark:from-slate-800 dark:via-slate-900 dark:to-slate-950',
    iconColor: 'text-slate-500 dark:text-slate-400',
    Icon: Package,
  }
  const Icon = config.Icon

  return (
    <div
      className={`relative flex h-full w-full flex-col items-center justify-center gap-2 overflow-hidden bg-gradient-to-br ${config.bg}`}
    >
      <div className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/30 blur-xl dark:bg-blue-500/10" />
      <span
        className={`relative flex h-14 w-14 items-center justify-center rounded-2xl bg-white/90 shadow-sm ring-1 ring-black/5 dark:bg-slate-900/85 dark:ring-white/10 ${config.iconColor}`}
      >
        <Icon className="h-7 w-7" />
      </span>
      <span className="relative text-xs font-semibold text-slate-600 dark:text-slate-300">{name}</span>
    </div>
  )
}

export function ReportCard({ report }: { report: Report }) {
  const locationText = report.location
    ? [report.location.district, report.location.province].filter(Boolean).join(', ')
    : 'Unknown location'

  return (
    <Link
      to={`/reports/${report.id}`}
      className="ll-card ll-card-hover group flex flex-col overflow-hidden"
    >
      <div className="relative h-48 w-full overflow-hidden bg-slate-100 dark:bg-slate-900">
        {report.images.length > 0 ? (
          <img
            src={report.images[0].imageUrl}
            alt={report.title}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.05]"
          />
        ) : (
          <CategoryArtwork slug={report.category.slug} name={report.category.name} />
        )}
        <div className="absolute left-3 top-3 flex items-center gap-1.5">
          <Badge tone={report.reportType === 'LOST' ? 'danger' : 'success'} solid>
            {report.reportType}
          </Badge>
        </div>
        {report.color && (
          <span className="absolute bottom-2.5 right-2.5 rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-medium text-slate-700 shadow-xs backdrop-blur dark:bg-slate-900/85 dark:text-slate-200">
            {report.color}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1 font-semibold text-blue-600 dark:text-blue-400">
              <Tag className="h-3 w-3" />
              {report.category.name}
            </span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              {new Date(report.eventTime).toLocaleDateString()}
            </span>
          </div>

          <h3 className="mt-2 line-clamp-1 text-base font-bold text-slate-900 group-hover:text-blue-600 dark:text-white dark:group-hover:text-blue-400">
            {report.title}
          </h3>
          <p className="mt-1 line-clamp-2 text-sm text-slate-600 dark:text-slate-300">
            {report.description}
          </p>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <span className="inline-flex items-center gap-1 truncate">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-blue-500 dark:text-blue-400" />
            <span className="truncate">{locationText}</span>
          </span>
          <span className="shrink-0 font-medium text-slate-700 dark:text-slate-300">
            {report.author.fullName}
          </span>
        </div>
      </div>
    </Link>
  )
}
