import { Component, type ReactNode } from 'react'

interface Props { children: ReactNode }
interface State { hasError: boolean; error: string }

export default class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { hasError: false, error: '' }
  }

  static getDerivedStateFromError(error: unknown): State {
    return { hasError: true, error: String(error) }
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center h-full p-8 text-center">
          <p className="text-red-400 font-mono text-sm mb-2">Something went wrong.</p>
          <p className="text-zinc-600 text-xs font-mono">{this.state.error}</p>
          <button
            onClick={() => this.setState({ hasError: false, error: '' })}
            className="mt-4 text-xs text-zinc-400 hover:text-zinc-100 underline"
          >
            Try again
          </button>
        </div>
      )
    }
    return this.props.children
  }
}
