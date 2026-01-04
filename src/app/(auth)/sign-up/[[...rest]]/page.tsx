import { SignUp } from '@clerk/nextjs';

export default function SignUpPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-black">
      <SignUp
        routing="hash"
        appearance={{
          elements: {
            formButtonPrimary: 'bg-white text-black hover:bg-gray-200',
            card: 'bg-zinc-900 border border-zinc-800',
            headerTitle: 'text-white',
            headerSubtitle: 'text-zinc-400',
            socialButtonsBlockButton: 'bg-zinc-800 border-zinc-700 text-white hover:bg-zinc-700',
            formFieldLabel: 'text-zinc-300',
            formFieldInput: 'bg-zinc-800 border-zinc-700 text-white',
            footerActionLink: 'text-white hover:text-gray-300',
          },
        }}
      />
    </div>
  );
}
