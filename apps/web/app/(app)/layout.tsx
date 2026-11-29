import { BottomNav } from '@/components/bottom-nav';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <main
        className="mx-auto min-h-dvh w-full max-w-lg px-4 pb-nav"
        style={{ paddingLeft: 'max(1rem, var(--safe-left))', paddingRight: 'max(1rem, var(--safe-right))' }}
      >
        {children}
      </main>
      <BottomNav />
    </>
  );
}
