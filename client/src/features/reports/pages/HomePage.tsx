import { useQuery } from '@tanstack/react-query'
import { Search, Sparkles, MessageSquare, Shield } from 'lucide-react'
import { apiClient } from '@/lib/apiClient'
import type { ApiResponse, Category } from '@/types/api'

export function HomePage() {
  const { data: categories, isLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const res = await apiClient.get<ApiResponse<Category[]>>('/categories')
      return res.data.data
    },
    retry: false,
  })

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <section className="rounded-2xl bg-gradient-to-br from-indigo-600 to-blue-700 px-6 py-14 text-white shadow-lg">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold tracking-wide uppercase">
            <Sparkles className="h-3.5 w-3.5" />
            Hybrid AI Matching
          </span>
          <h1 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl">
            Reconnect lost belongings with their rightful owners.
          </h1>
          <p className="mt-4 text-lg text-indigo-100">
            Search lost and found reports by location, category, and AI-powered semantic &amp; visual similarity.
          </p>
        </div>
      </section>

      <section className="mt-12 grid gap-6 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <Search className="h-6 w-6 text-indigo-600" />
          <h2 className="mt-3 font-semibold text-slate-900">Smart Search &amp; Geo Filter</h2>
          <p className="mt-1 text-sm text-slate-600">
            Filter items by category, color, timeframe, and PostGIS proximity without exposing exact private coordinates.
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <Sparkles className="h-6 w-6 text-indigo-600" />
          <h2 className="mt-3 font-semibold text-slate-900">Hybrid Matching Engine</h2>
          <p className="mt-1 text-sm text-slate-600">
            Combines structured rules with multilingual text embeddings and OpenCLIP image similarity.
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <MessageSquare className="h-6 w-6 text-indigo-600" />
          <h2 className="mt-3 font-semibold text-slate-900">Verified Claims &amp; Chat</h2>
          <p className="mt-1 text-sm text-slate-600">
            Ownership verification questions and real-time WebSocket chat ensure safe handovers.
          </p>
        </div>
      </section>

      <section className="mt-12">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-900">Categories</h2>
          <span className="inline-flex items-center gap-1 text-xs text-slate-500">
            <Shield className="h-3.5 w-3.5" />
            Live API status: {isLoading ? 'Connecting...' : categories ? 'Connected' : 'Offline (start backend)'}
          </span>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 md:grid-cols-4">
          {(categories ?? []).map((cat) => (
            <div
              key={cat.id}
              className="rounded-lg border border-slate-200 bg-white p-4 hover:border-indigo-300 transition"
            >
              <div className="font-medium text-slate-900">{cat.name}</div>
              {cat.description && (
                <div className="mt-1 text-xs text-slate-500">{cat.description}</div>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
