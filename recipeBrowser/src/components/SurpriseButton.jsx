import Button from './Button'

const SurpriseButton = (props) => {
    return (
        <Button variant="accent" className="px-5 py-3 shadow-lg" {...props}>
            Surprise Me!
        </Button>
    )
}

export default SurpriseButton