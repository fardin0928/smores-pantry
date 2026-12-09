import { useEffect, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router'
import { useAuth } from '../context/useAuth'
import { useKitchen } from '../context/useKitchen'

// The current page's link is underlined so users always know where they are
const linkClass = ({ isActive }) =>
  `rounded hover:text-toast ${isActive ? 'underline decoration-toast decoration-2 underline-offset-8' : ''}`

// In the phone menu: full-width rows that are easy to tap, current page highlighted
const menuLinkClass = ({ isActive }) =>
  `flex items-center rounded-xl px-3 py-3 text-lg hover:bg-cream/10 ${isActive ? 'bg-cream/15 font-bold' : ''}`

const PAGES = [
  { to: '/', label: 'Home', end: true },
  { to: '/recipes', label: 'Recipes' },
  { to: '/pantry', label: 'Fridge' },
  { to: '/shopping', label: 'Shopping', badge: true },
  { to: '/household', label: 'Household' },
  { to: '/bookmarks', label: 'Saved' },
  { to: '/posts', label: 'My Recipes' },
]

const Navbar = () => {
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const { shopping } = useKitchen()
  const [open, setOpen] = useState(false) // phone menu

  const toBuy = shopping?.filter((item) => !item.checked).length ?? 0
  const close = () => setOpen(false)

  // Escape closes the phone menu
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  //calls logout and return user to the Home page
  const handleLogout = () => {
    close()
    logout()
    navigate('/')
  }

  const links = (className) =>
    PAGES.map((page) => (
      <NavLink key={page.to} to={page.to} end={page.end} className={className} onClick={close}>
        {page.label}
        {page.badge && toBuy > 0 && (
          <span className="ml-1 rounded-full bg-graham px-2 text-sm font-bold text-chocolate">
            {toBuy}
            <span className="sr-only"> items to buy</span>
          </span>
        )}
      </NavLink>
    ))

  const logoutButton = (
    <button
      type="button"
      onClick={handleLogout}
      className="cursor-pointer rounded-full bg-graham px-4 py-2 font-bold text-chocolate hover:bg-toast"
    >
      Log out
    </button>
  )

  const signupLinks = (
    <>
      <Link to="/login" className="hover:text-toast" onClick={close}>
        Log in
      </Link>
      <Link
        to="/signup"
        onClick={close}
        className="rounded-full bg-graham px-4 py-2 font-bold text-chocolate hover:bg-toast"
      >
        Sign up
      </Link>
    </>
  )

  return (
    <nav className="bg-chocolate text-cream" aria-label="Main">
      <div className="flex items-center gap-x-6 p-4">
        <Link to="/" className="title mr-auto" onClick={close}>
          S'mores
        </Link>

        {/* Wide screens: everything in one row */}
        <div className="hidden items-center gap-x-6 lg:flex">
          {links(linkClass)}
          {user ? (
            <>
              <span>Hi, {user.name.split(' ')[0]}</span>
              {logoutButton}
            </>
          ) : (
            signupLinks
          )}
        </div>

        {/* Phones and tablets: a menu button */}
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls="phone-menu"
          className="flex cursor-pointer items-center gap-2 rounded-full border-2 border-graham px-4 py-2 font-bold lg:hidden"
        >
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
            {open ? (
              <path d="M3 3 L15 15 M15 3 L3 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            ) : (
              <path d="M2 4 H16 M2 9 H16 M2 14 H16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            )}
          </svg>
          Menu
          {!open && toBuy > 0 && (
            <span className="rounded-full bg-graham px-2 text-sm text-chocolate">
              {toBuy}
              <span className="sr-only"> items to buy</span>
            </span>
          )}
        </button>
      </div>

      {open && (
        <div id="phone-menu" className="border-t border-cream/20 px-4 pt-2 pb-4 lg:hidden">
          <div className="flex flex-col gap-1">{links(menuLinkClass)}</div>
          <div className="mt-3 flex items-center justify-between gap-4 border-t border-cream/20 px-3 pt-4">
            {user ? (
              <>
                <span>Signed in as {user.name.split(' ')[0]}</span>
                {logoutButton}
              </>
            ) : (
              signupLinks
            )}
          </div>
        </div>
      )}
    </nav>
  )
}

export default Navbar
