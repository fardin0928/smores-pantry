import Button from "./Button"
import { Link } from "react-router"

const ForgotPassword =() => {
    return(

        <div className= "min-h-screen bg-cream">

            <nav className=" flex items-center justify-between bg-chocolate text-cream px-9 py-5">
                <h1 className="title">S'mores</h1>

                <Link to="/" className="hover:text-toast">
                    Back to Home
                </Link>
            </nav>

            {/*two column layout */}
            <main className="grid grid-cols-1 md:grid-cols-2 min-h-[calc(100vh-80px)]">

                {/* left side */}
                <section className="bg-graham">
                    <div className="flex flex-col items-center justify-center h-full p-12 text-center">
                        <h2 className="display text-chocolate mb-4">
                            A taste for every occasion
                        </h2>

                        <p className="text-chocolate text-lg ">
                            Discover, share, and save your favorite recipes.
                        </p>

                        <img
                            src="/S'mores.png"
                            alt="Freshly made s'mores with toasted marshmallows and chocolate"
                            className="w-full max-w-ml self-center rounded-2xl shadow-lg mt-8"
                        />
                    </div>
                    

                </section>

                {/* right side */}
                <section className="bg-cream flex items-center justify-center p-9">
                    <div className="w-full max-w-md bg-white rounded-2xl shadow-lg p-8">
                        <h2 className="title text-center mb-2">
                            Forgot Your Password?
                        </h2>

                        <p className="text-center mb-8">
                            Lost your way around the campfire? Enter your email and we'll help you find your way back!
                        </p>

                        {/* Email */}
                        <div className="mb-5">
                            <label htmlFor="email" className="block text-sm font-semibold mb-2">
                                Email Address
                            </label>

                            <input
                                type="email"
                                id="email"
                                placeholder="Enter your email"
                                className="border-graham w-full border rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-toast"
                            />
                        </div>

                        <Button className="w-full py-3">
                            Send Reset Link
                        </Button>

                        <p className="text-center text-sm mt-6">
                            Remember your password?{' '}
                            <Link to="/login" className="font-bold text-toast hover:underline">
                                Log in
                            </Link>
                        </p>

                    </div>

                </section>

            </main>
  
        </div>
    )
}

export default ForgotPassword