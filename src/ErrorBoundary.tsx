import { Component, type ReactNode } from 'react'

export class ErrorBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children

    return (
      <main className="error-screen">
        <section role="alert">
          <h1>Не удалось открыть чат</h1>
          <p>Попробуйте запустить приложение ещё раз.</p>
          <button type="button" onClick={() => this.setState({ failed: false })}>
            Попробовать снова
          </button>
        </section>
      </main>
    )
  }
}
