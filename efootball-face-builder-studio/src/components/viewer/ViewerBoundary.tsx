import { Component, type ErrorInfo, type ReactNode } from 'react'
import { ErrorNotice } from '@/components/ui/EmptyState'

export function hasWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'))
  } catch {
    return false
  }
}

export class ViewerBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('3D viewer crashed', error, info.componentStack)
  }

  render() {
    if (this.state.error) {
      return (
        <div className="p-4">
          <ErrorNotice
            message={`The 3D viewer stopped working: ${this.state.error.message}`}
            onRetry={() => this.setState({ error: null })}
          />
        </div>
      )
    }
    return this.props.children
  }
}
