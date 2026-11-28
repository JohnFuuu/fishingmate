export function ConfigErrorPage({ message }: { message: string }) {
  return (
    <div className="app-shell grid place-items-center p-6">
      <div className="content-card max-w-md" role="alert">
        <h1 className="text-xl font-extrabold text-[#123746]">FishingMate isn’t configured</h1>
        <p className="mt-2 text-sm">{message}</p>
      </div>
    </div>
  )
}
