interface CoachingMessageProps {
  title: string;
  message: string;
}

export function CoachingMessage({ title, message }: CoachingMessageProps) {
  return (
    <div className="card-elevated rounded-xl border border-zinc-800/50 bg-zinc-900/50 p-4">
      <h3 className="mb-1 font-semibold text-white">{title}</h3>
      <p className="text-sm text-zinc-400">{message}</p>
    </div>
  );
}
