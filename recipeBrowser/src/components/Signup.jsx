import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import AuthLayout from './AuthLayout'
import Button from './Button'
import { useAuth } from '../context/useAuth'

const inputClass =
  'border-graham w-full border rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-toast'

const Signup = () => {
  const { signup } = useAuth()
  const navigate = useNavigate()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (password.length < 8) {
      setError('Your password must be at least 8 characters.')
      return
    }
    if (password !== confirmPassword) {
      setError('The passwords do not match.')
      return
    }

    setSubmitting(true)
    try {
      await signup(name.trim(), email, password)
      navigate('/', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout title="Join the Campfire!" subtitle="Create an account and start sharing your recipes.">
      <form onSubmit={handleSubmit}>
        <div className="mb-5">
          <label htmlFor="name" className="mb-2 block text-sm font-semibold">
            Full name
          </label>
          <input
            type="text"
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter your name"
            autoComplete="name"
            maxLength={60}
            required
            className={inputClass}
          />
        </div>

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

        <div className="mb-5">
          <label htmlFor="password" className="mb-2 block text-sm font-semibold">
            Password
          </label>
          <input
            type="password"
            id="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 8 characters"
            autoComplete="new-password"
            required
            className={inputClass}
          />
        </div>

        <div className="mb-6">
          <label htmlFor="confirmPassword" className="mb-2 block text-sm font-semibold">
            Confirm Password
          </label>
          <input
            type="password"
            id="confirmPassword"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter your password"
            autoComplete="new-password"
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
          {submitting ? 'Creating account...' : 'Create Account'}
        </Button>
      </form>

      {/*Removed Google Button Again*/}

      <p className="mt-6 text-center text-sm">
        Already have an account?{' '}
        <Link to="/login" className="font-bold underline hover:text-toast">
          Log in
        </Link>
      </p>
    </AuthLayout>
  )
}

export default Signup