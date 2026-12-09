import { capitalize, categories } from '../Filters'

// The meal-type dropdown that sits inside the search bar
const Filter = ({ value="all", onChange }) => {
    return (
        <select 
            aria-label="Meal type"
            value={value}
            onChange={(e)=> onChange?.(e.target.value)} 
            className="cursor-pointer rounded-full bg-graham px-4 py-2 focus:outline-none focus:ring-2 focus:ring-toast"
        >   
            <option value="all">All</option>
            {categories.map((category) => (
                <option key={category} value={category}>
                    {capitalize(category)}
                </option>
            ))}
        </select>
    )
}

export default Filter