import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ExternalLink, MessageSquare, Send } from 'lucide-react'
import { Avatar } from '@/components/ui/Avatar'
import { Badge, getStatusTone } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { conversationsApi } from '@/features/chat/api/conversationsApi'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { getApiErrorMessage } from '@/lib/apiClient'
import type { ChatMessage, Conversation } from '@/types/api'

const POLL_INTERVAL_MS = 5000

export function MessagesPage() {
  const { conversationId } = useParams<{ conversationId: string }>()
  const navigate = useNavigate()
  const location = useLocation()
  const { user } = useAuth()
  const { showError } = useToast()

  const [conversations, setConversations] = useState<Conversation[]>([])
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [loadingList, setLoadingList] = useState(true)
  const [loadingMessages, setLoadingMessages] = useState(false)
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)

  const messagesEndRef = useRef<HTMLDivElement | null>(null)

  const loadConversations = useCallback(async () => {
    if (!user) return
    try {
      const list = await conversationsApi.listMyConversations()
      setConversations(list)
      if (!conversationId && list.length > 0) {
        navigate(`/messages/${list[0].id}`, { replace: true })
      }
    } catch (err) {
      showError(getApiErrorMessage(err, 'Failed to load conversations.'))
    } finally {
      setLoadingList(false)
    }
  }, [user, conversationId, navigate, showError])

  useEffect(() => {
    if (!user) {
      setLoadingList(false)
      return
    }
    loadConversations()
  }, [user, loadConversations])

  const loadMessagesAndMarkRead = useCallback(
    async (convId: string, showSpinner = false) => {
      if (showSpinner) setLoadingMessages(true)
      try {
        const list = await conversationsApi.getMessages(convId)
        setMessages(list)
        const hasUnreadFromOther = list.some((m) => m.senderId !== user?.id && !m.read)
        if (hasUnreadFromOther) {
          await conversationsApi.markAsRead(convId)
          setConversations((prev) =>
            prev.map((c) => (c.id === convId ? { ...c, unreadCount: 0 } : c)),
          )
        }
      } catch (err) {
        if (showSpinner) {
          showError(getApiErrorMessage(err, 'Failed to load messages.'))
        }
      } finally {
        if (showSpinner) setLoadingMessages(false)
      }
    },
    [user?.id, showError],
  )

  useEffect(() => {
    if (!user || !conversationId) {
      setMessages([])
      return
    }
    loadMessagesAndMarkRead(conversationId, true)

    const timer = window.setInterval(() => {
      loadMessagesAndMarkRead(conversationId, false)
    }, POLL_INTERVAL_MS)

    return () => window.clearInterval(timer)
  }, [user, conversationId, loadMessagesAndMarkRead])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length])

  if (!user) {
    return (
      <div className="ll-container py-16">
        <div className="ll-card mx-auto max-w-md p-8 text-center">
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Sign in required</h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Please sign in to view and send messages.
          </p>
          <Link
            to="/login"
            state={{ from: location.pathname }}
            className="ll-btn ll-btn-primary mt-6"
          >
            Go to Sign In
          </Link>
        </div>
      </div>
    )
  }

  const activeConversation = conversations.find((c) => c.id === conversationId) || null

  const handleSend = async (e: FormEvent) => {
    e.preventDefault()
    if (!conversationId || !draft.trim()) return

    setSending(true)
    try {
      const sent = await conversationsApi.sendMessage(conversationId, draft.trim())
      setMessages((prev) => [...prev, sent])
      setDraft('')
      setConversations((prev) =>
        prev.map((c) =>
          c.id === conversationId
            ? {
                ...c,
                lastMessage: {
                  id: sent.id,
                  senderId: sent.senderId,
                  content: sent.content,
                  createdAt: sent.createdAt,
                },
              }
            : c,
        ),
      )
    } catch (err) {
      showError(getApiErrorMessage(err, 'Failed to send message.'))
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="ll-container py-8">
      <div className="mb-5">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Messages
        </h1>
        <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
          Direct conversations between report owners and claimants.
        </p>
      </div>

      <div className="ll-card grid overflow-hidden md:grid-cols-12 md:min-h-[560px]">
        {/* Left: Conversation List */}
        <aside className="border-b border-slate-200 dark:border-slate-800 md:col-span-4 md:border-b-0 md:border-r">
          <div className="border-b border-slate-100 px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-400 dark:border-slate-800">
            Conversations ({conversations.length})
          </div>

          {loadingList ? (
            <div className="p-4 space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-16 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
              ))}
            </div>
          ) : conversations.length === 0 ? (
            <div className="p-6 text-center text-sm text-slate-500 dark:text-slate-400">
              No conversations yet. Open a chat from a Claim or Report page.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {conversations.map((conv) => {
                const selected = conv.id === conversationId
                return (
                  <Link
                    key={conv.id}
                    to={`/messages/${conv.id}`}
                    className={`flex items-start gap-3 px-4 py-3.5 transition ${
                      selected
                        ? 'bg-blue-50/80 dark:bg-blue-500/15'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <Avatar name={conv.otherUser.fullName} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                          {conv.otherUser.fullName}
                        </span>
                        {conv.unreadCount > 0 && (
                          <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[11px] font-bold text-white">
                            {conv.unreadCount}
                          </span>
                        )}
                      </div>
                      <p className="truncate text-xs font-medium text-blue-600 dark:text-blue-400">
                        {conv.reportTitle}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                        {conv.lastMessage ? conv.lastMessage.content : 'No messages yet'}
                      </p>
                    </div>
                  </Link>
                )
              })}
            </div>
          )}
        </aside>

        {/* Right: Chat Window */}
        <section className="flex flex-col md:col-span-8">
          {!conversationId || !activeConversation ? (
            <div className="flex flex-1 items-center justify-center p-8">
              <EmptyState
                icon={<MessageSquare className="h-6 w-6" />}
                title="Select a conversation"
                description="Choose a conversation from the left sidebar or start one from a claim."
              />
            </div>
          ) : (
            <>
              {/* Chat Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar name={activeConversation.otherUser.fullName} />
                  <div className="min-w-0">
                    <h2 className="truncate text-sm font-bold text-slate-900 dark:text-white">
                      {activeConversation.otherUser.fullName}
                    </h2>
                    <Link
                      to={`/reports/${activeConversation.reportId}`}
                      className="inline-flex items-center gap-1 truncate text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
                    >
                      <span>
                        {activeConversation.reportType}: {activeConversation.reportTitle}
                      </span>
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </Link>
                  </div>
                </div>
                <Badge tone={getStatusTone(activeConversation.claimStatus)}>
                  Claim: {activeConversation.claimStatus}
                </Badge>
              </div>

              {/* Messages */}
              <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/70 p-5 max-h-[430px] dark:bg-slate-950/40">
                {loadingMessages ? (
                  <div className="space-y-3">
                    <div className="h-12 w-2/3 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
                    <div className="ml-auto h-12 w-1/2 animate-pulse rounded-2xl bg-blue-100 dark:bg-blue-900/40" />
                  </div>
                ) : messages.length === 0 ? (
                  <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                    No messages yet. Say hello to start coordinating!
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isMine = msg.senderId === user.id
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm shadow-xs ${
                            isMine
                              ? 'rounded-br-sm bg-gradient-to-br from-blue-600 to-indigo-600 text-white'
                              : 'rounded-bl-sm border border-slate-200 bg-white text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
                          }`}
                        >
                          <p className="whitespace-pre-wrap break-words leading-relaxed">
                            {msg.content}
                          </p>
                        </div>
                        <span className="mt-1 text-[11px] text-slate-400">
                          {new Date(msg.createdAt).toLocaleString()}
                          {isMine && msg.read ? ' · Read' : ''}
                        </span>
                      </div>
                    )
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Input Bar */}
              <form
                onSubmit={handleSend}
                className="flex items-center gap-2.5 border-t border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900/80"
              >
                <input
                  type="text"
                  required
                  maxLength={2000}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Type a message..."
                  className="ll-input flex-1"
                />
                <button
                  type="submit"
                  disabled={sending || !draft.trim()}
                  className="ll-btn ll-btn-primary shrink-0 px-4"
                >
                  <Send className="h-4 w-4" />
                  <span className="hidden sm:inline">{sending ? 'Sending...' : 'Send'}</span>
                </button>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  )
}
