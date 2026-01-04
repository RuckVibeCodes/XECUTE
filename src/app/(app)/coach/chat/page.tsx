import { redirect } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { ChatInterface } from '@/components/coach/chat-interface';
import { getCurrentUser } from '@/lib/actions/auth';

interface ChatPageProps {
  searchParams: Promise<{ conversation?: string }>;
}

export default async function ChatPage({ searchParams }: ChatPageProps) {
  const user = await getCurrentUser();

  if (!user) {
    redirect('/sign-in');
  }

  if (!user.onboarding_completed) {
    redirect('/onboarding');
  }

  const params = await searchParams;
  const conversationId = params.conversation;

  return (
    <div className="flex min-h-screen flex-col bg-black">
      {/* Custom Header */}
      <header className="sticky top-0 z-40 border-b border-zinc-800 bg-black/95 backdrop-blur supports-[backdrop-filter]:bg-black/80">
        <div className="mx-auto flex h-14 max-w-md items-center px-4">
          <Link
            href="/coach"
            className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
            <span className="font-medium text-white">Ask Coach X</span>
          </Link>
        </div>
      </header>

      <main className="flex flex-1 flex-col">
        <ChatInterface initialConversationId={conversationId} />
      </main>
    </div>
  );
}
