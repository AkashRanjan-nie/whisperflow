export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-8 text-center">
      <div className="max-w-md w-full space-y-4">
        <div className="inline-block px-3 py-1 bg-amber-100 text-amber-800 text-xs font-semibold rounded-full tracking-wide">
          DEMO MODE • HACKATHON PROTOTYPE
        </div>
        <h1 className="text-6xl font-extrabold tracking-tight text-slate-900">
          SARA
        </h1>
        <p className="text-lg text-slate-600 font-medium">
          Voice-first AI action agent for Indian senior citizens
        </p>
        <div className="pt-6 border-t border-slate-200 text-sm text-slate-500">
          Layer 1 Active: Core Event Bus & Persistence Loaded
        </div>
      </div>
    </main>
  );
}
