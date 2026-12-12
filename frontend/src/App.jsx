import { useMemo, useRef, useState } from "react"

const navigation = [
  { id: "home", label: "Home", href: "index.html" },
  { id: "resources", label: "Resources", href: "resources.html" },
  { id: "contact", label: "Contact", href: "contact.html" },
  { id: "about", label: "About", href: "about.html" },
]

const resources = [
  {
    category: "Books",
    initial: "W",
    color: "bg-blue-600",
    title: "Placeholder resource A",
  },
  {
    category: "Notes",
    initial: "S",
    color: "bg-indigo-600",
    title: "Placeholder resource B",
  },
  {
    category: "Past Papers",
    initial: "D",
    color: "bg-violet-600",
    title: "Placeholder resource C",
  },
  {
    category: "Slides",
    initial: "DB",
    color: "bg-sky-600",
    title: "Placeholder resource D",
  },
  {
    category: "CDFs",
    initial: "OS",
    color: "bg-cyan-600",
    title: "Placeholder resource E",
  },
  {
    category: "External Links",
    initial: "M",
    color: "bg-teal-600",
    title: "Placeholder resource F",
  },
]

const categories = [
  "All",
  "Past Papers",
  "Books",
  "Slides",
  "Notes",
  "CDFs",
  "External Links",
]

const iconPaths = {
  book: (
    <>
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.41-1.41" />
    </>
  ),
  moon: <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
}

function Icon({ name, className = "size-5" }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {iconPaths[name]}
    </svg>
  )
}

function Header({ page, dark, onThemeToggle }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [authMode, setAuthMode] = useState(null)
  const dialogRef = useRef(null)

  function openAuth(mode) {
    setAuthMode(mode)
    dialogRef.current?.showModal()
  }

  function closeAuth() {
    dialogRef.current?.close()
    setAuthMode(null)
  }

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90">
        <div className="container-page flex h-18 items-center justify-between">
          <a
            href="index.html"
            className="flex items-center gap-2.5 font-bold tracking-tight"
          >
            <span className="grid size-9 place-items-center rounded-xl bg-blue-600 text-white shadow-lg shadow-blue-600/20">
              <Icon name="book" />
            </span>
            <span className="text-lg">
              Study <span className="text-blue-600">Hub</span>
            </span>
          </a>
          <nav
            aria-label="Main navigation"
            className="hidden items-center gap-8 text-sm font-medium md:flex"
          >
            {navigation.map((item) => (
              <a
                key={item.id}
                href={item.href}
                aria-current={page === item.id ? "page" : undefined}
                className={`transition hover:text-blue-600 ${page === item.id
                    ? "text-blue-600"
                    : "text-slate-600 dark:text-slate-300"
                  }`}
              >
                {item.label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onThemeToggle}
              aria-label="Toggle color theme"
              className="grid size-10 place-items-center rounded-full text-slate-600 transition hover:bg-slate-100 hover:text-blue-600 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Icon name={dark ? "sun" : "moon"} />
            </button>
            <button
              type="button"
              onClick={() => openAuth("signup")}
              className="hidden rounded-lg px-3 py-2 text-sm font-semibold text-blue-600 sm:block"
            >
              Sign Up
            </button>
            <button
              type="button"
              onClick={() => openAuth("login")}
              className="hidden rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-600/20 sm:block"
            >
              Login
            </button>
            <button
              type="button"
              id="menu-toggle"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label={
                menuOpen ? "Close navigation menu" : "Open navigation menu"
              }
              aria-expanded={menuOpen}
              className="grid size-10 place-items-center rounded-lg md:hidden"
            >
              <Icon name={menuOpen ? "close" : "menu"} />
            </button>
          </div>
        </div>
        {menuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="container-page border-t border-slate-200 py-4 dark:border-slate-800 md:hidden"
          >
            {navigation.map((item) => (
              <a
                key={item.id}
                href={item.href}
                aria-current={page === item.id ? "page" : undefined}
                className={`block rounded-lg px-3 py-3 font-medium ${page === item.id
                    ? "bg-blue-50 text-blue-600 dark:bg-blue-950"
                    : "hover:bg-slate-100 dark:hover:bg-slate-900"
                  }`}
              >
                {item.label}
              </a>
            ))}
          </nav>
        )}
      </header>
      <dialog
        ref={dialogRef}
        onClose={() => setAuthMode(null)}
        onClick={(event) => {
          if (event.target === dialogRef.current) closeAuth()
        }}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/60 backdrop:backdrop-blur-sm dark:bg-slate-900 dark:text-white"
      >
        <div className="p-7 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="eyebrow">Coming soon</p>
              <h2 className="mt-2 text-2xl font-bold">
                {authMode === "signup"
                  ? "Create your Study Hub account"
                  : "Log in to Study Hub"}
              </h2>
            </div>
            <button
              type="button"
              onClick={closeAuth}
              aria-label="Close dialog"
              className="grid size-9 place-items-center rounded-full bg-slate-100 text-slate-500 hover:text-slate-900 dark:bg-slate-800 dark:text-slate-300"
            >
              <Icon name="close" />
            </button>
          </div>
          <p className="mt-4 leading-7 text-slate-600 dark:text-slate-300">
            {authMode === "signup"
              ? "Account creation is not available in this frontend preview yet."
              : "Login is not available in this frontend preview yet."}
          </p>
          <div className="mt-6 rounded-2xl border border-blue-100 bg-blue-50 p-4 text-sm text-blue-800 dark:border-blue-900 dark:bg-blue-950 dark:text-blue-200">
            Authentication will be connected in a future development phase.
          </div>
          <button
            type="button"
            onClick={closeAuth}
            className="mt-6 w-full rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700"
          >
            Got it
          </button>
        </div>
      </dialog>
    </>
  )
}

function Footer() {
  return (
    <footer className="bg-slate-950 py-10 text-slate-400">
      <div className="container-page flex flex-col items-center justify-center gap-6 text-sm sm:flex-row">
        <p>© 2026 Study Hub. Made for better learning.</p>
      </div>
    </footer>
  )
}

function HomePage() {
  return (
    <main>
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(59,130,246,.18),transparent_35%)]" />
        <div className="container-page relative grid items-center gap-14 py-20 lg:grid-cols-[1.08fr_.92fr] lg:py-28">
          <div>
            <span className="mb-6 inline-flex rounded-full border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-bold tracking-wide text-blue-700 uppercase dark:border-blue-900 dark:bg-blue-950 dark:text-blue-300">
              Built for curious minds
            </span>
            <h1 className="max-w-3xl text-5xl leading-[1.05] font-extrabold tracking-tight sm:text-6xl">
              Everything you need to{" "}
              <span className="text-blue-600">study smarter.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-slate-600 dark:text-slate-300">
              One organized home for trusted course materials, from past papers
              and books to lecture slides and notes.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <a href="resources.html" className="primary-button">
                Browse resources <span aria-hidden="true">→</span>
              </a>
              <a
                href="about.html"
                className="rounded-xl border border-slate-300 bg-white px-6 py-3.5 font-semibold transition hover:border-blue-500 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-900"
              >
                Learn more
              </a>
            </div>
            <div className="mt-10 flex gap-8 text-sm text-slate-500 dark:text-slate-400">
              <div>
                <strong className="block text-2xl text-slate-900 dark:text-white">
                  2.5k+
                </strong>
                Resources
              </div>
              <div>
                <strong className="block text-2xl text-slate-900 dark:text-white">
                  800+
                </strong>
                Students
              </div>
              <div>
                <strong className="block text-2xl text-slate-900 dark:text-white">
                  40+
                </strong>
                Courses
              </div>
            </div>
          </div>
          <div className="relative hidden lg:block">
            <div className="absolute -inset-8 rotate-3 rounded-[2.5rem] bg-blue-100 dark:bg-blue-950" />
            <div className="relative rounded-3xl border border-blue-100 bg-white p-7 shadow-2xl shadow-blue-900/10 dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-500">Your library</p>
                  <p className="text-xl font-bold">Recently added</p>
                </div>
                <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-700">
                  12 new
                </span>
              </div>
              {resources.slice(0, 3).map((resource) => (
                <div
                  key={resource.title}
                  className="mb-3 flex items-center gap-4 rounded-2xl border border-slate-100 p-4 dark:border-slate-800"
                >
                  <span
                    className={`grid size-11 place-items-center rounded-xl font-bold text-white ${resource.color}`}
                  >
                    {resource.initial}
                  </span>
                  <div>
                    <p className="font-semibold">{resource.title}</p>
                    <p className="text-sm text-slate-500">
                      Course · Details to be added
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
      <section className="border-y border-slate-200 bg-white py-16 dark:border-slate-800 dark:bg-slate-900">
        <div className="container-page grid gap-6 text-center sm:grid-cols-3">
          {[
            "Verified|Reliable course material",
            "Organized|Search less, learn more",
            "Accessible|Ready when you need it",
          ].map((feature) => {
            const [title, description] = feature.split("|")
            return (
              <div key={title}>
                <p className="text-2xl font-bold text-blue-600">{title}</p>
                <p className="mt-1 text-slate-500">{description}</p>
              </div>
            )
          })}
        </div>
      </section>
    </main>
  )
}

function ResourcesPage() {
  const [filter, setFilter] = useState("All")
  const [query, setQuery] = useState("")
  const filteredResources = useMemo(
    () =>
      resources.filter((resource) => {
        const categoryMatches = filter === "All" || resource.category === filter
        const searchMatches =
          `${resource.category} ${resource.title} Course Details to be added`
            .toLowerCase()
            .includes(query.trim().toLowerCase())
        return categoryMatches && searchMatches
      }),
    [filter, query],
  )

  return (
    <main>
      <section className="container-page py-16 sm:py-20">
        <p className="eyebrow">Resource library</p>
        <h1 className="page-title">Find what you need.</h1>
        <p className="mt-4 max-w-2xl text-lg text-slate-600 dark:text-slate-300">
          Curated academic material, organized for less searching and more
          learning.
        </p>
        <div className="mt-8 max-w-2xl">
          <label htmlFor="resource-search" className="sr-only">
            Search resources
          </label>
          <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-5 shadow-sm transition focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:focus-within:ring-blue-950">
            <span aria-hidden="true" className="text-xl text-slate-400">
              ⌕
            </span>
            <input
              id="resource-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="w-full bg-transparent py-4 outline-none placeholder:text-slate-400"
              placeholder="Search by title, course, or resource type..."
            />
          </div>
          <p aria-live="polite" className="mt-2 min-h-5 text-sm text-slate-500">
            {query.trim()
              ? `${filteredResources.length} resource${filteredResources.length === 1 ? "" : "s"
              } found`
              : ""}
          </p>
        </div>
        <div className="mt-9 flex gap-2 overflow-x-auto pb-2">
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setFilter(category)}
              aria-pressed={filter === category}
              className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${filter === category
                  ? "bg-blue-600 text-white"
                  : "border border-slate-200 dark:border-slate-700"
                }`}
            >
              {category}
            </button>
          ))}
        </div>
        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredResources.map((resource) => (
            <article
              key={resource.title}
              className="rounded-2xl border border-slate-200 bg-white p-6 transition hover:-translate-y-1 hover:shadow-xl dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex justify-between">
                <span
                  className={`grid size-12 place-items-center rounded-2xl font-bold text-white ${resource.color}`}
                >
                  {resource.initial}
                </span>
                <span className="text-xs font-bold text-slate-500">
                  PLACEHOLDER
                </span>
              </div>
              <p className="mt-6 text-xs font-bold text-blue-600 uppercase">
                {resource.category}
              </p>
              <h2 className="mt-2 text-lg font-bold">{resource.title}</h2>
              <p className="mt-2 text-sm text-slate-500">
                Course · Details to be added
              </p>
              <p className="mt-6 text-sm text-slate-500">
                Resource link placeholder
              </p>
            </article>
          ))}
          {filteredResources.length === 0 && (
            <p className="text-slate-500 md:col-span-2 lg:col-span-3">
              No resources match your search.
            </p>
          )}
        </div>
      </section>
    </main>
  )
}

function AboutPage() {
  return (
    <main>
      <section className="container-page grid items-center gap-14 py-16 lg:grid-cols-2 lg:py-24">
        <div className="grid grid-cols-2 gap-4">
          <div className="rounded-3xl bg-blue-600 p-7 text-white">
            <p className="text-4xl font-extrabold">One</p>
            <p className="mt-2 text-blue-100">
              organized place for every course.
            </p>
          </div>
          <div className="mt-10 rounded-3xl bg-slate-200 p-7 dark:bg-slate-800">
            <p className="text-4xl font-extrabold text-blue-600">Always</p>
            <p className="mt-2 text-slate-600 dark:text-slate-300">
              easy to find and access.
            </p>
          </div>
        </div>
        <div>
          <p className="eyebrow">About Study Hub</p>
          <h1 className="page-title">Knowledge should be easy to find.</h1>
          <p className="mt-5 leading-7 text-slate-600 dark:text-slate-300">
            Study Hub brings reliable academic materials into one clear,
            searchable library. Students and instructors can spend less time
            hunting through chats and broken links—and more time learning.
          </p>
          <p className="mt-4 leading-7 text-slate-600 dark:text-slate-300">
            Resources are grouped by course and type, making the right material
            available exactly when it is needed.
          </p>
          <a href="resources.html" className="primary-button mt-8">
            Explore the library →
          </a>
        </div>
      </section>
      <section className="border-y border-slate-200 bg-white py-16 dark:border-slate-800 dark:bg-slate-900">
        <div className="container-page">
          <h2 className="text-center text-3xl font-bold">
            Built around students
          </h2>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {[
              [
                "Reliable",
                "Useful resources without expired files or missing permissions.",
              ],
              [
                "Clear",
                "Simple categories make course materials quick to locate.",
              ],
              [
                "Collaborative",
                "A shared academic library for students and instructors.",
              ],
            ].map(([title, description]) => (
              <div
                key={title}
                className="rounded-2xl bg-slate-50 p-6 dark:bg-slate-800"
              >
                <h3 className="font-bold text-blue-600">{title}</h3>
                <p className="mt-2 text-slate-600 dark:text-slate-300">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  )
}

function ContactPage() {
  const [submitted, setSubmitted] = useState(false)

  function handleSubmit(event) {
    event.preventDefault()
    event.currentTarget.reset()
    setSubmitted(true)
  }

  return (
    <main className="bg-blue-600 py-16 text-white sm:py-20">
      <div className="container-page grid gap-12 lg:grid-cols-[.8fr_1.2fr]">
        <div>
          <p className="font-bold text-blue-100 uppercase">Get in touch</p>
          <h1 className="mt-3 text-4xl font-bold">
            Have a question or resource to share?
          </h1>
          <p className="mt-5 leading-7 text-blue-100">
            We would love to hear from you. Send a message and our team will get
            back to you soon.
          </p>
          <p className="mt-8 font-semibold">hello@studyhub.edu</p>
        </div>
        <form
          onSubmit={handleSubmit}
          onChange={() => setSubmitted(false)}
          className="rounded-3xl bg-white p-6 text-slate-900 shadow-2xl sm:p-8 dark:bg-slate-900 dark:text-white"
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="text-sm font-semibold">
              Name
              <input required className="field" placeholder="Your name" />
            </label>
            <label className="text-sm font-semibold">
              Email
              <input
                required
                type="email"
                className="field"
                placeholder="you@example.com"
              />
            </label>
          </div>
          <label className="mt-5 block text-sm font-semibold">
            Subject
            <input required className="field" placeholder="How can we help?" />
          </label>
          <label className="mt-5 block text-sm font-semibold">
            Message
            <textarea
              required
              rows="5"
              className="field resize-none"
              placeholder="Write your message..."
            />
          </label>
          <button type="submit" className="primary-button mt-5 w-full">
            {submitted ? "Message sent — thank you!" : "Send message"}
          </button>
        </form>
      </div>
    </main>
  )
}

function App() {
  const pageName =
    window.location.pathname.split("/").pop()?.replace(".html", "") || "index"
  const page = pageName === "index" ? "home" : pageName
  const [dark, setDark] = useState(() =>
    document.documentElement.classList.contains("dark"),
  )
  const Page =
    page === "resources"
      ? ResourcesPage
      : page === "about"
        ? AboutPage
        : page === "contact"
          ? ContactPage
          : HomePage

  function toggleTheme() {
    const nextDark = !dark
    setDark(nextDark)
    document.documentElement.classList.toggle("dark", nextDark)
    localStorage.setItem("study-hub-theme", nextDark ? "dark" : "light")
  }

  return (
    <div className="page-shell">
      <Header page={page} dark={dark} onThemeToggle={toggleTheme} />
      <Page />
      <Footer />
    </div>
  )
}

export default App
