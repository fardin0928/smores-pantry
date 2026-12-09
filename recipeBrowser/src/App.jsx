import Home from "./components/Home";
import Login from "./components/Login";
import Bookmarks from "./components/Bookmarks";
import Signup from "./components/Signup";
import Posts from "./components/Posts";
import PostRecipe from "./components/PostRecipe";
import RecipeDetail from "./components/RecipeDetail";
import ProtectedRoute from "./components/ProtectedRoute";
import Pantry from "./components/Pantry";
import ShoppingList from "./components/ShoppingList";
import Household from "./components/Household";
import BrowseRecipes from "./components/BrowseRecipes";

import { Routes, Route } from "react-router";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/recipes" element={<BrowseRecipes />} />
      <Route path="/recipes/:id" element={<RecipeDetail />} />

      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />

      {/* These pages need a logged-in user */}

      <Route
        path="/pantry"
        element={
          <ProtectedRoute>
            <Pantry />
          </ProtectedRoute>
        }
      />
      <Route
        path="/shopping"
        element={
          <ProtectedRoute>
            <ShoppingList />
          </ProtectedRoute>
        }
      />
      <Route
        path="/household"
        element={
          <ProtectedRoute>
            <Household />
          </ProtectedRoute>
        }
      />
      <Route
        path="/bookmarks"
        element={
          <ProtectedRoute>
            <Bookmarks />
          </ProtectedRoute>
        }
      />
      <Route
        path="/posts"
        element={
          <ProtectedRoute>
            <Posts />
          </ProtectedRoute>
        }
      />
      <Route
        path="/posts/new"
        element={
          <ProtectedRoute>
            <PostRecipe />
          </ProtectedRoute>
        }
      />

      <Route
        path="*"
        element={<p className="mt-20 text-center text-xl">Page not found.</p>}
      />
    </Routes>
  );
}

export default App;
