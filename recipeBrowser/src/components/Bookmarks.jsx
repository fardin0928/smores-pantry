import { useEffect, useState } from "react";
import { Link } from "react-router"
import Recipes from "./Recipes"
import Navbar from "./Navbar"
import PageHeader from "./PageHeader"
import { api } from "../api";
import { useAuth } from "../context/useAuth";

function Bookmarks(){
  const { user } = useAuth();
  const [saved, setSaved] = useState(null); // Still loading
  const [error, setError] = useState("");

  useEffect(() => {
    api("/bookmarks")
      .then(setSaved)
      .catch((err) => setError(err.message));
  }, []);

  const bookmarks = saved
    ? saved.filter((recipe) => user.bookmarks.includes(recipe._id))
    : null;


    let content;
  if (error) {
    content = <p className="mt-16 text-center text-lg">{error}</p>;
  } else if (bookmarks === null) {
    content = (
      <p className="mt-16 text-center text-lg">Loading your bookmarks...</p>
    );
  } else if (bookmarks.length > 0) {
    content = <Recipes recipes={bookmarks} title={`${bookmarks.length} saved`} />;
   } else{
        content=
        <div className="mx-auto mt-16 flex max-w-2xl flex-col items-center rounded-3xl bg-white px-8 py-12 text-center shadow-md">
            {/*Bookmark empty look */}
            <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-graham">
                <span className="text-5xl">🔖</span>
            </div>

            <h2 className="font-title text-3xl font-bold">
                No Bookmarks Yet!
            </h2>

            <p className="mt-3 max-w-md text-lg">
                Looks like your campfire is missing some recipes.
                Explore our collection and save your favorites!
            </p>

            <Link
                to="/recipes"
                className="mt-6 rounded-full bg-toast-dark px-6 py-3 font-bold text-white transition hover:bg-chocolate"
            >
                Browse Recipes
            </Link>

        </div>
    }
    return(
        <div className="pb-16">
            <Navbar />
            <PageHeader
                icon="🔖"
                title="Saved Recipes"
                subtitle="Recipes you want to come back to. Open one to check it against your pantry."
            />

            {content}
        </div>
    )
}

export default Bookmarks