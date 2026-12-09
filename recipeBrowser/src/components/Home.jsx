import { Link } from 'react-router'
import Navbar from './Navbar'
import Landing from './Landing'
import Dashboard from './Dashboard'
import { useAuth } from '../context/useAuth'

// Logged-in users get their household dashboard; everyone else sees what the app is for.
// Searching every recipe lives on its own page (/recipes).
function Home() {
  const { user, loading } = useAuth()

  return (
    <div className="pb-24">
      <Navbar />

      {loading ? <p className="mt-20 text-center text-xl">Loading...</p> : user ? <Dashboard /> : <Landing />}

      {!loading && (
        <div className="mt-14 text-center">
          <Link
            to="/recipes"
            className="inline-block rounded-full bg-toast-dark px-6 py-3 text-lg font-bold text-white hover:bg-chocolate"
          >
            Browse all recipes →
          </Link>
        </div>
      )}
    </div>
  )
}

export default Home
