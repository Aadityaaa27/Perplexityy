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
            {sortedChats.map((chat) => (
              <button
                onClick={() => openChat(chat.id)}
                key={chat.id}
                type='button'
                disabled={loading}
                className={`w-full cursor-pointer truncate rounded-xl border px-3 py-2 text-left text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${
                  currentChatId === chat.id
                    ? 'border-white/50 bg-white/10 text-white'
                    : 'border-transparent text-white/65 hover:border-white/20 hover:bg-white/5 hover:text-white'
                }`}
              >
                {chat.title}
              </button>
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
              </div>
            ))}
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