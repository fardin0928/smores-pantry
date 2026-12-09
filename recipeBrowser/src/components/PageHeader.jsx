// The title band at the top of each page, so every screen says what it is for
const PageHeader = ({ icon, title, subtitle, children }) => (
  <header className="mx-4 mt-8 flex flex-wrap items-center gap-6 rounded-3xl bg-graham px-6 py-8 sm:px-8 xl:mx-auto xl:max-w-6xl">
    {icon && (
      <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-cream text-4xl" aria-hidden="true">
        {icon}
      </span>
    )}
    <div className="min-w-0 flex-1">
      <h1 className="font-title text-4xl font-bold">{title}</h1>
      {subtitle && <p className="mt-2 max-w-2xl text-lg">{subtitle}</p>}
    </div>
    {children}
  </header>
)

export default PageHeader
