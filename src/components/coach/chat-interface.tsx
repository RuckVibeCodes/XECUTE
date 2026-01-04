'use client';

import { useState, useRef, useEffect } from 'react';
import Image from 'next/image';
import { Send, Loader2 } from 'lucide-react';
import { sendChatMessage, getConversationMessages } from '@/lib/actions/coach';
import { ChatMessage } from './chat-message';
import { SuggestionChips } from './suggestion-chips';
import { cn } from '@/lib/utils';

interface ChatInterfaceProps {
  initialConversationId?: string;
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
  createdAt?: string;
}

export function ChatInterface({ initialConversationId }: ChatInterfaceProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | undefined>(
    initialConversationId
  );
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Load existing conversation messages
  useEffect(() => {
    if (initialConversationId) {
      loadConversation(initialConversationId);
    }
  }, [initialConversationId]);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Auto-resize textarea
  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.style.height = 'auto';
      inputRef.current.style.height = `${Math.min(inputRef.current.scrollHeight, 120)}px`;
    }
  }, [inputValue]);

  const loadConversation = async (convId: string) => {
    const msgs = await getConversationMessages(convId);
    setMessages(
      msgs.map((m) => ({
        role: m.role,
        content: m.content,
        createdAt: m.createdAt,
      }))
    );
  };

  const handleSend = async () => {
    const message = inputValue.trim();
    if (!message || isLoading) return;

    // Add user message immediately
    setMessages((prev) => [...prev, { role: 'user', content: message }]);
    setInputValue('');
    setIsLoading(true);

    try {
      const result = await sendChatMessage(message, conversationId);

      if (result.success && result.response) {
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', content: result.response! },
        ]);
        if (result.conversationId) {
          setConversationId(result.conversationId);
        }
      } else {
        // Show error message
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            content: "Sorry, I couldn't process that. Try again.",
          },
        ]);
      }
    } catch (error) {
      console.error('Error sending message:', error);
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: 'Something went wrong. Try again.' },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSuggestionClick = (suggestion: string) => {
    setInputValue(suggestion);
    inputRef.current?.focus();
  };

  return (
    <div className="flex flex-1 flex-col">
      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center px-4">
            <Image
              src="/images/coach-x-avatar.png"
              alt="Coach X"
              width={80}
              height={80}
              className="h-20 w-20 rounded-full mb-4"
            />
            <h2 className="text-lg font-medium text-white mb-2">Ask Coach X</h2>
            <p className="text-sm text-zinc-500 mb-6 max-w-xs">
              Get answers about fitness, nutrition, mindset, or anything else on your mind.
            </p>
            <SuggestionChips onSelect={handleSuggestionClick} />
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((message, index) => (
              <ChatMessage key={index} message={message} />
            ))}
            {isLoading && (
              <div className="flex items-center gap-3">
                <Image
                  src="/images/coach-x-avatar.png"
                  alt="Coach X"
                  width={32}
                  height={32}
                  className="h-8 w-8 rounded-full shrink-0"
                />
                <div className="flex items-center gap-2 text-zinc-500">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span className="text-sm">Coach X is typing...</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="border-t border-zinc-800 bg-zinc-900/50 p-4">
        <div className="flex items-end gap-2">
          <textarea
            ref={inputRef}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask Coach X anything..."
            className="flex-1 resize-none rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-3 text-white placeholder:text-zinc-500 focus:border-violet-500 focus:outline-none"
            rows={1}
            disabled={isLoading}
          />
          <button
            onClick={handleSend}
            disabled={!inputValue.trim() || isLoading}
            className={cn(
              'flex h-12 w-12 items-center justify-center rounded-xl transition-colors',
              inputValue.trim() && !isLoading
                ? 'bg-violet-600 text-white hover:bg-violet-500'
                : 'bg-zinc-800 text-zinc-500'
            )}
          >
            {isLoading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <Send className="h-5 w-5" />
            )}
          </button>
        </div>
        <p className="mt-2 text-center text-xs text-zinc-600">
          Coach X provides general guidance, not medical advice
        </p>
      </div>
    </div>
  );
}
