import { useState, Component } from 'react'
import { useAuth } from './utils/auth'
import LoginPage from './pages/LoginPage'
import AdminLayout from './pages/admin/AdminLayout'
import WaiterLayout from './pages/waiter/WaiterLayout'
import ChefLayout from './pages/chef/ChefLayout'

class ErrorBoundary extends Component {
  constructor(props) { super(props); this.state = { hasError: false, error: null } }
  static getDerivedStateFromError(error) { return { hasError: true, error } }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: 40, color: '#e11d48', background: '#fff1f2', height: '100vh', fontFamily: 'monospace' }}>
          <h2>Oops! Something went wrong.</h2>
          <pre style={{ background: '#000', color: '#fff', padding: 20, borderRadius: 8, overflow: 'auto' }}>
            {this.state.error?.toString()}
          </pre>
          <button onClick={() => window.location.reload()} style={{ padding: '10px 20px', cursor: 'pointer' }}>Reload Page</button>
        </div>
      )
    }
    return this.props.children
  }
}

export default function App() {
  const { user } = useAuth()

  if (!user) return <LoginPage />

  let content
  switch (user.role) {
    case 'admin':    content = <AdminLayout />; break
    case 'waiter':   content = <WaiterLayout />; break
    case 'chef':     content = <ChefLayout />; break
    default:         content = <LoginPage />; break
  }

  return <ErrorBoundary>{content}</ErrorBoundary>
}
