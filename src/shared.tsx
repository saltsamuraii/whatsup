export function ChatIcon() {
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M5 16.5 3.5 20.5 8 18.5A8.5 8.5 0 1 0 5 16.5Z" strokeLinejoin="round" />
    </svg>
  )
}

export function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback
}
