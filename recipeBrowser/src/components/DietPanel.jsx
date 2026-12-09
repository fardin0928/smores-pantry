import { useState } from 'react'
import Button from './Button'
import { allergyOptions, capitalize, dietTags } from '../Filters'
import { useAuth } from '../context/useAuth'
import { useKitchen } from '../context/useKitchen'
import { useToast } from '../context/useToast'

const chip = (active, tone = 'leaf') =>
  `cursor-pointer rounded-full border-2 px-4 py-1 font-bold ${
    active
      ? tone === 'berry'
        ? 'border-berry bg-berry text-white'
        : 'border-leaf bg-leaf text-white'
      : 'border-chocolate bg-white'
  }`

const describe = (diet) =>
  [...diet.tags.map(capitalize), ...diet.allergies.map((a) => `no ${a}`)].join(' · ') || 'Eats everything'

// Set your own diet and allergies, and see everyone else's
export default function DietPanel() {
  const { user, saveDiet } = useAuth()
  const { household } = useKitchen()
  const showToast = useToast()
  const [tags, setTags] = useState(user.diet?.tags ?? [])
  const [allergies, setAllergies] = useState(user.diet?.allergies ?? [])
  const [busy, setBusy] = useState(false)

  const toggle = (list, setList, value) =>
    setList(list.includes(value) ? list.filter((v) => v !== value) : [...list, value])

  const changed =
    [...tags].sort().join() !== [...(user.diet?.tags ?? [])].sort().join() ||
    [...allergies].sort().join() !== [...(user.diet?.allergies ?? [])].sort().join()

  const save = async () => {
    setBusy(true)
    try {
      await saveDiet({ tags, allergies })
      showToast('Saved. Recipes and roommates\' food now take this into account.')
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mt-8">
      <h2 className="font-title text-2xl font-bold">Diets & allergies</h2>
      <p className="mt-1">
        Cooking for the house is easier when everyone knows who can eat what. Recipes show who they're fine for, and
        food in the fridge warns you if it clashes with your allergies.
      </p>

      <section className="mt-4 rounded-3xl bg-white p-6 shadow-md" aria-labelledby="my-diet">
        <h3 id="my-diet" className="font-title text-xl font-bold">
          Yours
        </h3>

        <fieldset className="mt-4">
          <legend className="font-bold">I eat</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {dietTags.map((tag) => (
              <button
                key={tag}
                type="button"
                aria-pressed={tags.includes(tag)}
                onClick={() => toggle(tags, setTags, tag)}
                className={chip(tags.includes(tag))}
              >
                {capitalize(tag)}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="mt-5">
          <legend className="font-bold">I'm allergic to</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {allergyOptions.map((allergy) => (
              <button
                key={allergy}
                type="button"
                aria-pressed={allergies.includes(allergy)}
                onClick={() => toggle(allergies, setAllergies, allergy)}
                className={chip(allergies.includes(allergy), 'berry')}
              >
                {capitalize(allergy)}
              </button>
            ))}
          </div>
        </fieldset>

        <Button variant="accent" className="mt-5" onClick={save} disabled={busy || !changed}>
          {busy ? 'Saving...' : changed ? 'Save' : 'Saved'}
        </Button>
      </section>

      <section className="mt-6" aria-labelledby="house-diets">
        <h3 id="house-diets" className="font-title text-xl font-bold">
          Everyone in {household.name}
        </h3>
        <ul className="mt-3 flex flex-col gap-2">
          {household.members.map((member) => (
            <li key={member._id} className="flex flex-wrap justify-between gap-2 rounded-2xl bg-white px-5 py-3 shadow-sm">
              <span className="font-bold">
                {member.name.split(' ')[0]}
                {member.me && ' (you)'}
              </span>
              <span>{describe(member.diet)}</span>
            </li>
          ))}
        </ul>
      </section>

      <p className="mt-6 rounded-2xl border-2 border-berry p-4">
        <strong>Important:</strong> S'mores checks ingredient names, not labels. It can miss hidden ingredients, so always
        check the packet when someone has an allergy.
      </p>
    </div>
  )
}
