import { useNavigate } from 'react-router'
import { useAuth } from '../context/useAuth'
import Button from './Button'

const BookmarkButton = ({ recipeId }) => {

  //authentication and navigation
  const { user, toggleBookmark } = useAuth()
  const navigate = useNavigate()

  //check whether a recipe is bookmarked
  const saved = Boolean(user?.bookmarks.includes(recipeId))
  const handleClick = () => (user ? toggleBookmark(recipeId) : navigate('/login'))

  return (
    //display the button
    <Button onClick={handleClick} variant={saved ? 'accent' : 'default'} aria-pressed={saved}>
      {saved ? 'Bookmarked' : 'Bookmark'}
    </Button>
  )
}

export default BookmarkButton