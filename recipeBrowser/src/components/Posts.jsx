import { useEffect, useState } from 'react'
import { Link } from "react-router"
import Navbar from "./Navbar"
import Recipes from "./Recipes"
import { api } from '../api'

function Posts() {
  const [posts, setPosts] = useState(null) // null = still loading
  const [error, setError] = useState('')

  useEffect(() => {
    api('/recipes/mine')
      .then(setPosts)
      .catch((err) => setError(err.message))
  }, [])

  const handleDelete = async (recipe) => {
    if (!window.confirm(`Delete "${recipe.title}"? This cannot be undone.`)) return
    try {
      await api(`/recipes/${recipe._id}`, { method: 'DELETE' })
      setPosts((current) => current.filter((item) => item._id !== recipe._id))
    } catch (err) {
      setError(err.message)
    }
  }
  
  let content
  if (error) {
    content = <p className="mt-16 text-center text-lg">{error}</p>
  } else if (posts === null) {
    content = <p className="mt-16 text-center text-lg">Loading your posts...</p>
  } else if (posts.length > 0) {
    content = <Recipes recipes={posts} title="Your Recipes" onDelete={handleDelete} showBookmark={false} />
  } else {
    content = (
      <div className="mx-auto mt-16 max-w-2xl rounded-3xl bg-white px-8 py-12 text-center shadow-md">
        <h2 className="font-title text-3xl font-bold">No posts yet!</h2>
        <p className="mt-3 text-lg">Share your first recipe and light the campfire.</p>
        <Link
          to="/posts/new"
          className="mt-6 inline-block rounded-full bg-toast-dark px-6 py-3 font-bold text-white hover:bg-chocolate"
        >
          Post a recipe
        </Link>
      </div>
    )
  }

  return (
    <div className='pb-16'>
      <Navbar />

        <div className="mx-auto mt-10 flex max-w-6xl flex-wrap items-center justify-between gap-4 rounded-3xl bg-graham px-10 py-8">
            <div>
              <h1 className="font-title text-4xl font-bold">My Posts</h1>
              <p className="mt-2 text-lg">Recipes you've shared with the campfire.</p>
            </div>

            <Link
              to="/posts/new"
              className="rounded-full bg-toast-dark px-6 py-3 font-bold text-white transition hover:bg-chocolate"
            >
                + Post a recipe
            </Link>
        </div>

        {content}
      </div>
  )
}

export default Posts