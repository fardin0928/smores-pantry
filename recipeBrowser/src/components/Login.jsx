import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import AuthLayout from './AuthLayout'
import Button from './Button'
import { useAuth } from '../context/useAuth'

const inputClass =
    'border-graham w-full border rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-toast'

const Login = () => {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await login(email, password)

      // Go Home or whatever page they were trying to open
      navigate(location.state?.from || '/', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout title="Welcome back!" subtitle="Ready to join us by the campfire?"> {/* Can change the message later*/}
      <form onSubmit={handleSubmit}>
        <div className="mb-5">
          <label htmlFor="email" className="mb-2 block text-sm font-semibold">
            Email Address
          </label>
          <input
            type="email"
            id="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email"
            autoComplete="email"
            required
            className={inputClass}
          />
        </div>

        <div className="mb-6">
          <label htmlFor="password" className="mb-2 block text-sm font-semibold">
            Password
          </label>
          <input
            type="password"
            id="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            autoComplete="current-password"
            required
            className={inputClass}
          />
        </div>

        {error && (
          <p role="alert" className="mb-4 text-center font-semibold text-red-700">
            {error}
          </p>
        )}

        <Button type="submit" disabled={submitting} className="w-full py-3">
          {submitting ? 'Logging in...' : 'Log in'}
        </Button>
      </form>

        {/*Removed Google Button */}

      <p className="mt-6 text-center text-sm">
        Don't have an account?{' '}
        <Link to="/signup" className="font-bold underline hover:text-toast">
          Sign up
        </Link>
      </p>
    </AuthLayout>
  )
}

export default Login