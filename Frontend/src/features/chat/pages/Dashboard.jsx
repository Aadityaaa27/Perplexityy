import React, { useEffect, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import { useSelector } from 'react-redux'
import { useChat } from '../hooks/useChat'
import remarkGfm from 'remark-gfm'
import { useAuth } from '../../auth/hook/useAuth'


const Dashboard = () => {
  const chat = useChat()
  const { initializeSocketConnection, handleGetChats, handleNewChat } = chat
  const [ chatInput, setChatInput ] = useState('')
  const [ pendingMessage, setPendingMessage ] = useState(null)
  const [ openMenuChatId, setOpenMenuChatId ] = useState(null)
  const [ deletingChatId, setDeletingChatId ] = useState(null)
  const [ copiedMessageId, setCopiedMessageId ] = useState(null)
  const [ copyError, setCopyError ] = useState('')
  const chats = useSelector((state) => state.chat.chats)
  const currentChatId = useSelector((state) => state.chat.currentChatId)
  const loading = useSelector((state) => state.chat.loading)
  const error = useSelector((state) => state.chat.error)
  const authError = useSelector((state) => state.auth.error)
  const { handleLogout } = useAuth()
  const sortedChats = Object.values(chats).sort((firstChat, secondChat) => (
    new Date(secondChat.lastUpdated || 0).getTime() - new Date(firstChat.lastUpdated || 0).getTime()
  ))

  useEffect(() => {
    initializeSocketConnection()
    handleGetChats()
  }, [initializeSocketConnection, handleGetChats])

  const handleSubmitMessage = async (event) => {
    event.preventDefault()

    const trimmedMessage = chatInput.trim()
    if (!trimmedMessage || loading) {
      return
    }

    setPendingMessage({ content: trimmedMessage, failed: false })
    setChatInput('')
    const sent = await chat.handleSendMessage({ message: trimmedMessage, chatId: currentChatId })
    if (sent) {
      setPendingMessage(null)
    } else {
      setPendingMessage({ content: trimmedMessage, failed: true })
    }
  }

  const copyMessage = async (message) => {
    setCopyError('')
    if (!navigator.clipboard?.writeText) {
      setCopyError('Clipboard access is unavailable in this browser.')
      return
    }

    try {
      await navigator.clipboard.writeText(message.content)
      setCopiedMessageId(message.id)
    } catch (error) {
      setCopyError(
        error instanceof Error
          ? `Unable to copy message: ${error.message}`
          : 'Unable to copy message. Check clipboard permissions and try again.'
      )
    }
  }

  const openChat = (chatId) => {
    chat.handleOpenChat(chatId,chats)
  }

  const startNewChat = () => {
    if (loading) {
      return
    }

    handleNewChat()
    setChatInput('')
    setPendingMessage(null)
    setOpenMenuChatId(null)
  }

  const deleteHistoryChat = async (historyChat) => {
    if (!window.confirm(`Delete "${historyChat.title}"? This cannot be undone.`)) {
      setOpenMenuChatId(null)
      return
    }

    setDeletingChatId(historyChat.id)
    const deleted = await chat.handleDeleteChat(historyChat.id)
    setDeletingChatId(null)
    setOpenMenuChatId(null)

    if (deleted && currentChatId === historyChat.id) {
      setChatInput('')
      setPendingMessage(null)
    }
  }

  return (
    <main className='min-h-screen w-full bg-[#07090f] p-3 text-white md:p-5'>
      <section className='mx-auto flex h-[calc(100vh-1.5rem)] w-full gap-4 rounded-3xl border   p-1 md:h-[calc(100vh-2.5rem)] md:gap-6 md:p-1 border-none'>
        <aside className='hidden h-full w-72 shrink-0 rounded-3xl border  bg-[#080b12] p-4 md:flex md:flex-col'>
          <h1 className='mb-5 text-2xl font-semibold tracking-tight'>Perplexity</h1>

          <button
            type='button'
            onClick={startNewChat}
            disabled={loading}
            className='mb-6 flex w-full items-center justify-center gap-2 rounded-xl border border-white/40 px-4 py-3 text-sm font-medium transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50'
          >
            <span aria-hidden='true' className='text-lg leading-none'>+</span>
            New chat
          </button>

          <h2 className='mb-3 text-xs font-semibold uppercase tracking-wider text-white/50'>History</h2>
          <div className='min-h-0 flex-1 space-y-2 overflow-y-auto pr-1'>
            {sortedChats.length === 0 && (
              <p className='px-2 py-3 text-sm text-white/45'>Your searches will appear here.</p>
            )}
            {sortedChats.map((historyChat) => (
              <div
                key={historyChat.id}
                className={`group flex items-center gap-1 rounded-xl border transition ${
                  currentChatId === historyChat.id
                    ? 'border-white/30 bg-white/10'
                    : 'border-transparent hover:border-white/20 hover:bg-white/5'
                }`}
              >
                <button
                  onClick={() => {
                    openChat(historyChat.id)
                    setOpenMenuChatId(null)
                  }}
                  type='button'
                  disabled={loading}
                  className={`min-w-0 flex-1 cursor-pointer truncate px-3 py-2 text-left text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${
                    currentChatId === historyChat.id ? 'text-white' : 'text-white/65 group-hover:text-white'
                  }`}
                >
                  {historyChat.title}
                </button>
                <div
                  className='relative shrink-0 pr-1'
                  onBlur={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget)) {
                      setOpenMenuChatId(null)
                    }
                  }}
                >
                  <button
                    type='button'
                    aria-label={`More options for ${historyChat.title}`}
                    aria-haspopup='menu'
                    aria-expanded={openMenuChatId === historyChat.id}
                    disabled={loading || deletingChatId === historyChat.id}
                    onClick={() => setOpenMenuChatId(
                      openMenuChatId === historyChat.id ? null : historyChat.id
                    )}
                    className='rounded-lg p-1.5 text-white/55 transition hover:bg-white/10 hover:text-white focus:text-white disabled:cursor-not-allowed disabled:opacity-40'
                  >
                    <svg aria-hidden='true' viewBox='0 0 24 24' className='h-4 w-4' fill='currentColor'>
                      <circle cx='5' cy='12' r='1.7' />
                      <circle cx='12' cy='12' r='1.7' />
                      <circle cx='19' cy='12' r='1.7' />
                    </svg>
                  </button>
                  {openMenuChatId === historyChat.id && (
                    <div
                      role='menu'
                      className='absolute right-0 top-full z-30 mt-1 min-w-32 rounded-lg border border-white/15 bg-[#11151f] p-1 shadow-xl'
                    >
                      <button
                        type='button'
                        role='menuitem'
                        disabled={deletingChatId === historyChat.id}
                        onClick={() => deleteHistoryChat(historyChat)}
                        className='w-full rounded-md px-3 py-2 text-left text-sm text-red-300 transition hover:bg-red-400/10 hover:text-red-200 disabled:opacity-50'
                      >
                        Delete chat
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </aside>

        <section className='relative max-w-3/5 mx-auto flex h-full min-w-0 flex-1 flex-col gap-4'>
          <header className='flex shrink-0 items-center justify-end gap-3'>
            {authError && <p role='alert' className='text-sm text-red-400'>{authError}</p>}
            <button
              type='button'
              onClick={startNewChat}
              disabled={loading}
              className='rounded-lg border border-white/40 px-4 py-2 text-sm font-medium text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50 md:hidden'
            >
              New chat
            </button>
            <button
              type='button'
              onClick={handleLogout}
              className='rounded-lg border border-white/40 px-4 py-2 text-sm font-medium text-white transition hover:bg-white/10'
            >
              Logout
            </button>
          </header>
          <div className='messages flex-1 space-y-3 overflow-y-auto pr-1 pb-30'>
            {!currentChatId && !pendingMessage && !loading && (
              <div className='flex h-full flex-col items-center justify-center px-4 text-center'>
                <h2 className='text-2xl font-semibold tracking-tight text-white md:text-3xl'>
                  What would you like to explore?
                </h2>
                <p className='mt-3 max-w-md text-sm text-white/55 md:text-base'>
                  Ask a question to start a new search. Your conversations will be saved in History.
                </p>
              </div>
            )}
            {chats[ currentChatId ]?.messages.map((message) => (
              <div
                key={message.id}
                className={`max-w-[82%] w-fit rounded-2xl px-4 py-3 text-sm md:text-base ${message.role === 'user'
                    ? 'ml-auto rounded-br-none bg-white/12 text-white'
                    : 'mr-auto border-none text-white/90'
                  }`}
              >
                <div>
                  {message.role === 'user' ? (
                    <p>{message.content}</p>
                  ) : (
                    <ReactMarkdown
                      components={{
                        p: ({ children }) => <p className='mb-2 last:mb-0'>{children}</p>,
                        ul: ({ children }) => <ul className='mb-2 list-disc pl-5'>{children}</ul>,
                        ol: ({ children }) => <ol className='mb-2 list-decimal pl-5'>{children}</ol>,
                        code: ({ children }) => <code className='rounded bg-white/10 px-1 py-0.5'>{children}</code>,
                        pre: ({ children }) => <pre className='mb-2 overflow-x-auto rounded-xl bg-black/30 p-3'>{children}</pre>
                      }}
                      remarkPlugins={[remarkGfm]}
                    >
                      {message.content}
                    </ReactMarkdown>
                  )}
                  <button
                    type='button'
                    onClick={() => copyMessage(message)}
                    aria-label={`Copy ${message.role === 'user' ? 'your message' : 'answer'}`}
                    className='mt-2 inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-white/55 transition hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-1 focus-visible:outline-white'
                  >
                    {copiedMessageId === message.id ? 'Copied!' : 'Copy'}
                  </button>
                </div>
              </div>
            ))}
            {copyError && (
              <p role='alert' className='text-sm text-red-400'>{copyError}</p>
            )}
            {pendingMessage && (
              <div className='ml-auto w-fit max-w-[82%] rounded-2xl rounded-br-none bg-white/12 px-4 py-3 text-sm text-white md:text-base'>
                <p>{pendingMessage.content}</p>
                <p className='mt-1 text-xs text-white/60'>
                  {pendingMessage.failed ? 'Not sent. Check the error below and try again.' : 'Sending...'}
                </p>
              </div>
            )}
            {loading && <p className='text-sm text-white/60'>Searching the web and preparing an answer...</p>}
            {error && <p role='alert' className='text-sm text-red-400'>{error}</p>}
          </div>

          <footer className='rounded-3xl w-full absolute bottom-2 border border-white/60 bg-[#080b12] p-4 md:p-5'>
            <form onSubmit={handleSubmitMessage} className='flex flex-col gap-3 md:flex-row'>
              <input
                type='text'
                value={chatInput}
                onChange={(event) => setChatInput(event.target.value)}
                placeholder='Type your message...'
                disabled={loading}
                className='w-full rounded-2xl border border-white/50 bg-transparent px-4 py-3 text-lg text-white outline-none transition placeholder:text-white/45 focus:border-white/90'
              />
              <button
                type='submit'
                disabled={!chatInput.trim() || loading}
                className='rounded-2xl border border-white/60 px-6 py-3 text-lg font-semibold text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50'
              >
                {loading ? 'Searching...' : 'Send'}
              </button>
            </form>
          </footer>
        </section>
      </section>
    </main>
  )
}

export default Dashboard