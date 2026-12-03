// Shown while a page loads
export default function Loading() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-white">
      <div className="flex flex-col items-center gap-4">
        <div className="relative h-14 w-14">
          <div className="absolute inset-0 rounded-full border-4 border-sky-100" />
          <div className="absolute inset-0 animate-spin rounded-full border-4 border-transparent border-t-[#2384c6]" />
        </div>
        <p className="text-sm font-semibold tracking-wide text-[#123c68]">
          COTEX
        </p>
      </div>
    </div>
  );
}
