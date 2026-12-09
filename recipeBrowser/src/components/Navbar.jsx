import { Link, NavLink, useNavigate } from 'react-router'
import { useAuth } from '../context/useAuth'
import { useKitchen } from '../context/useKitchen'

// The current page's link is underlined so users always know where they are
const linkClass = ({ isActive }) =>
  `rounded hover:text-toast ${isActive ? 'underline decoration-toast decoration-2 underline-offset-8' : ''}`

const Navbar = () => {
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const { shopping } = useKitchen()

  const toBuy = shopping?.filter((item) => !item.checked).length ?? 0

  //calls logout and return user to the Home page
  const handleLogout = () => {
    logout()
    navigate('/')
  }

  return (
    <nav className="flex flex-wrap items-center gap-x-6 gap-y-3 bg-chocolate p-4 text-cream" aria-label="Main">
      <Link to="/" className="title mr-auto">
        S'mores
      </Link>

      <NavLink to="/" end className={linkClass}>
        Home
      </NavLink>

      <NavLink to="/recipes" className={linkClass}>
        Recipes
      </NavLink>

      <NavLink to="/pantry" className={linkClass}>
        Fridge
      </NavLink>

      <NavLink to="/shopping" className={linkClass}>
        Shopping
        {toBuy > 0 && (
          <span className="ml-1 rounded-full bg-graham px-2 text-sm font-bold text-chocolate">
            {toBuy}
            <span className="sr-only"> items to buy</span>
          </span>
        )}
      </NavLink>

      <NavLink to="/household" className={linkClass}>
        Household
      </NavLink>

      <NavLink to="/bookmarks" className={linkClass}>
        Saved
      </NavLink>

      <NavLink to="/posts" className={linkClass}>
        My Recipes
      </NavLink>

      {/* Conditional rendering for what to show on the Navbar */}
      {user ? (
        <>
          <span className="hidden sm:inline">Hi, {user.name.split(' ')[0]}</span>
          <button
            type="button"
            onClick={handleLogout}
            className="cursor-pointer rounded-full bg-graham px-4 py-2 font-bold text-chocolate hover:bg-toast"
          >
            Log out
          </button>
        </>
      ) : (
        <>
          <Link to="/login" className="hover:text-toast">
            Log in
          </Link>
          <Link
            to="/signup"
            className="rounded-full bg-graham px-4 py-2 font-bold text-chocolate hover:bg-toast"
          >
            Sign up
          </Link>
        </>
      )}
    </nav>
  )
}

export default Navbar
