import { useEffect, useMemo, useRef, useState } from "react"
import { apiRequest } from "./api"

const navigation = [
  { id: "home", label: "Home", href: "index.html" },
  { id: "resources", label: "Resources", href: "resources.html" },
  { id: "contact", label: "Contact", href: "contact.html" },
  { id: "about", label: "About", href: "about.html" },
]

const categories = [
  { label: "All", value: "" },
  { label: "Past Papers", value: "past-paper" },
  { label: "Books", value: "book" },
  { label: "Slides", value: "slides" },
  { label: "Notes", value: "notes" },
  { label: "CDFs", value: "cdf" },
  { label: "Assignments", value: "assignment" },
  { label: "Other", value: "other" },
]

const resourceCategories = categories.filter(({ value }) => value)
const addCourseOption = "__add_course__"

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

function Header({
  page,
  dark,
  user,
  token,
  authMode,
  onAuthModeChange,
  onLogin,
  onProfileUpdated,
  onLogout,
  onThemeToggle,
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const visibleNavigation =
    user?.role === "admin"
      ? [
          ...navigation,
          {
            id: "admin",
            label: "Admin panel",
            href: "admin.html",
          },
        ]
      : navigation
  const [authForm, setAuthForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  })
  const [authError, setAuthError] = useState("")
  const [authNotice, setAuthNotice] = useState("")
  const [authSubmitting, setAuthSubmitting] = useState(false)
  const dialogRef = useRef(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (authMode && !dialog.open) dialog.showModal()
    if (!authMode && dialog.open) dialog.close()
  }, [authMode])

  function openAuth(mode) {
    const email = mode === "forgot-password" ? authForm.email : ""
    setAuthForm(
      mode === "profile"
        ? { name: user.name, email: user.email, password: "", confirmPassword: "" }
        : { name: "", email, password: "", confirmPassword: "" },
    )
    setAuthError("")
    setAuthNotice("")
    onAuthModeChange(mode)
  }

  function closeAuth() {
    dialogRef.current?.close()
    onAuthModeChange(null)
  }

  async function submitAuth(event) {
    event.preventDefault()
    setAuthError("")
    setAuthNotice("")
    setAuthSubmitting(true)
    try {
      if (authMode === "profile") {
        const result = await apiRequest("/auth/profile", {
          method: "PUT",
          token,
          body: JSON.stringify({ name: authForm.name, email: authForm.email }),
        })
        onProfileUpdated(result.user)
        closeAuth()
        return
      }
      if (authMode === "forgot-password") {
        const result = await apiRequest("/auth/forgot-password", {
          method: "POST",
          body: JSON.stringify({ email: authForm.email }),
        })
        setAuthNotice(result.message)
        return
      }
      if (authMode === "reset-password") {
        if (authForm.password !== authForm.confirmPassword) {
          throw new Error("Passwords do not match")
        }
        const resetToken = new URLSearchParams(window.location.search).get("resetToken")
        if (!resetToken) throw new Error("The password reset link is invalid or expired")
        const result = await apiRequest("/auth/reset-password", {
          method: "POST",
          body: JSON.stringify({ token: resetToken, password: authForm.password }),
        })
        window.history.replaceState({}, "", window.location.pathname)
        setAuthForm({ name: "", email: "", password: "", confirmPassword: "" })
        setAuthNotice(result.message)
        onAuthModeChange("login")
        return
      }
      const mode = authMode === "signup" ? "register" : "login"
      const result = await apiRequest(`/auth/${mode}`, {
        method: "POST",
        body: JSON.stringify(authForm),
      })
      onLogin(result)
      closeAuth()
    } catch (error) {
      setAuthError(error.message)
    } finally {
      setAuthSubmitting(false)
    }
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
            {visibleNavigation.map((item) => (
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
            {user ? (
              <>
                <button
                  type="button"
                  onClick={() => openAuth("profile")}
                  className="hidden items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 sm:flex dark:text-slate-200 dark:hover:bg-slate-800"
                  aria-label={`Edit account information for ${user.name}`}
                >
                  <span className="whitespace-nowrap">{user.name}</span>
                  <span className="text-xs font-medium text-blue-600">Edit</span>
                </button>
                <button
                  type="button"
                  onClick={onLogout}
                  className="hidden rounded-lg bg-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-700 sm:block dark:bg-slate-800 dark:text-slate-200"
                >
                  Log out
                </button>
              </>
            ) : (
              <>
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
              </>
            )}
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
            {visibleNavigation.map((item) => (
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
            {user ? (
              <>
                <button
                  type="button"
                  onClick={() => openAuth("profile")}
                  className="mt-2 block w-full rounded-lg px-3 py-3 text-left font-semibold text-blue-600"
                >
                  Edit account ({user.name})
                </button>
                <button
                  type="button"
                  onClick={onLogout}
                  className="block w-full rounded-lg px-3 py-3 text-left font-semibold text-slate-600 dark:text-slate-300"
                >
                  Log out
                </button>
              </>
            ) : (
              <div className="mt-2 flex gap-3 px-3">
                <button
                  type="button"
                  onClick={() => openAuth("signup")}
                  className="font-semibold text-blue-600"
                >
                  Sign Up
                </button>
                <button
                  type="button"
                  onClick={() => openAuth("login")}
                  className="font-semibold text-blue-600"
                >
                  Login
                </button>
              </div>
            )}
          </nav>
        )}
      </header>
      <dialog
        ref={dialogRef}
        onClose={() => onAuthModeChange(null)}
        onClick={(event) => {
          if (event.target === dialogRef.current) closeAuth()
        }}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/60 backdrop:backdrop-blur-sm dark:bg-slate-900 dark:text-white"
      >
        <div className="p-7 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="eyebrow">
                {authMode === "profile"
                  ? "Account settings"
                  : authMode === "forgot-password" || authMode === "reset-password"
                    ? "Password recovery"
                    : "Study Hub account"}
              </p>
              <h2 className="mt-2 text-2xl font-bold">
                {authMode === "profile"
                  ? "Edit account information"
                  : authMode === "signup"
                    ? "Create your Study Hub account"
                    : authMode === "forgot-password"
                      ? "Forgot your password?"
                      : authMode === "reset-password"
                        ? "Choose a new password"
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
          <form onSubmit={submitAuth} className="mt-6 space-y-4">
            {(authMode === "signup" || authMode === "profile") && (
              <label className="block text-sm font-semibold">
                Name
                <input
                  required
                  minLength={2}
                  value={authForm.name}
                  onChange={(event) =>
                    setAuthForm({ ...authForm, name: event.target.value })
                  }
                  className="field"
                  autoComplete="name"
                />
              </label>
            )}
            {authMode !== "reset-password" && (
              <label className="block text-sm font-semibold">
                Account email
                <input
                  required
                  type="email"
                  value={authForm.email}
                  onChange={(event) =>
                    setAuthForm({ ...authForm, email: event.target.value })
                  }
                  className="field"
                  autoComplete="email"
                />
              </label>
            )}
            {authMode !== "profile" && authMode !== "forgot-password" && (
              <label className="block text-sm font-semibold">
                {authMode === "reset-password" ? "New password" : "Password"}
                <input
                  required
                  minLength={6}
                  type="password"
                  value={authForm.password}
                  onChange={(event) =>
                    setAuthForm({ ...authForm, password: event.target.value })
                  }
                  className="field"
                  autoComplete={authMode === "login" ? "current-password" : "new-password"}
                />
              </label>
            )}
            {authMode === "reset-password" && (
              <label className="block text-sm font-semibold">
                Confirm new password
                <input
                  required
                  minLength={6}
                  type="password"
                  value={authForm.confirmPassword}
                  onChange={(event) =>
                    setAuthForm({ ...authForm, confirmPassword: event.target.value })
                  }
                  className="field"
                  autoComplete="new-password"
                />
              </label>
            )}
            {authMode === "login" && (
              <button
                type="button"
                onClick={() => openAuth("forgot-password")}
                className="text-sm font-semibold text-blue-600 hover:text-blue-700"
              >
                Forgot password?
              </button>
            )}
            {authMode === "forgot-password" && (
              <button
                type="button"
                onClick={() => openAuth("login")}
                className="text-sm font-semibold text-blue-600 hover:text-blue-700"
              >
                Back to login
              </button>
            )}
            {authError && (
              <p role="alert" className="text-sm text-red-600">{authError}</p>
            )}
            {authNotice && (
              <p role="status" className="text-sm text-emerald-700">{authNotice}</p>
            )}
            <button
              type="submit"
              disabled={authSubmitting}
              className="w-full rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {authSubmitting
                ? "Please wait..."
                : authMode === "profile"
                  ? "Save changes"
                  : authMode === "signup"
                    ? "Create account"
                    : authMode === "forgot-password"
                      ? "Send reset link"
                      : authMode === "reset-password"
                        ? "Reset password"
                        : "Log in"}
            </button>
          </form>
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
  const [recentResources, setRecentResources] = useState([])
  const [recentResourcesLoading, setRecentResourcesLoading] = useState(true)
  const [recentResourcesError, setRecentResourcesError] = useState("")
  const [stats, setStats] = useState(null)
  const [statsError, setStatsError] = useState("")

  useEffect(() => {
    let active = true
    apiRequest("/stats")
      .then(({ stats: result }) => {
        if (active) setStats(result)
      })
      .catch((requestError) => {
        if (active) setStatsError(requestError.message)
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    let active = true
    apiRequest("/resources")
      .then(({ resources: result }) => {
        if (active) setRecentResources(result.slice(0, 3))
      })
      .catch((requestError) => {
        if (active) setRecentResourcesError(requestError.message)
      })
      .finally(() => {
        if (active) setRecentResourcesLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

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
            <div className="mt-10">
              <div className="flex gap-8 text-sm text-slate-500 dark:text-slate-400">
                {[
                  ["resources", "Resources"],
                  ["accounts", "Accounts"],
                  ["courses", "Courses"],
                ].map(([key, label]) => (
                  <div key={key}>
                    <strong className="block text-2xl text-slate-900 dark:text-white">
                      {stats ? stats[key].toLocaleString() : statsError ? "—" : "…"}
                    </strong>
                    {label}
                  </div>
                ))}
              </div>
              {statsError && (
                <p role="alert" className="mt-2 text-xs text-red-600">
                  Could not load statistics: {statsError}
                </p>
              )}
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
                {recentResources.length > 0 && (
                  <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-700">
                    {recentResources.length} available
                  </span>
                )}
              </div>
              {recentResourcesLoading ? (
                <p className="py-6 text-sm text-slate-500">Loading uploads...</p>
              ) : recentResourcesError ? (
                <p role="alert" className="py-6 text-sm text-red-600">
                  Could not load recent uploads: {recentResourcesError}
                </p>
              ) : recentResources.length === 0 ? (
                <p className="py-6 text-sm text-slate-500">None added yet.</p>
              ) : recentResources.map((resource, index) => (
                <div
                  key={resource._id}
                  className="mb-3 flex items-center gap-4 rounded-2xl border border-slate-100 p-4 dark:border-slate-800"
                >
                  <span
                    className={`grid size-11 place-items-center rounded-xl font-bold text-white ${
                      ["bg-blue-600", "bg-indigo-600", "bg-violet-600"][index]
                    }`}
                  >
                    {resource.title.slice(0, 2).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="font-semibold">{resource.title}</p>
                    <p className="text-sm text-slate-500">
                      {resource.course?.code || "Course"}
                      {resource.course?.title ? ` · ${resource.course.title}` : ""}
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

function ResourceUploadForm({
  user,
  courses,
  coursesLoading,
  courseLoadError,
  selectedCourseId,
  onCourseChange,
  onSubmit,
  uploadError,
  uploadNotice,
  uploading,
}) {
  const addingCourse = selectedCourseId === addCourseOption

  return (
    <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
      <p className="text-sm text-slate-500 sm:col-span-2">
        Uploading as <strong>{user.email}</strong>
      </p>
      <label className="text-sm font-semibold">
        Resource title
        <input required name="title" className="field" />
      </label>
      <label className="text-sm font-semibold">
        Course
        <select
          required
          name="course"
          value={selectedCourseId}
          onChange={(event) => onCourseChange(event.target.value)}
          className="field"
          disabled={coursesLoading}
        >
          <option value="">
            {coursesLoading ? "Loading courses..." : "Select a course"}
          </option>
          {courses.map((course) => (
            <option key={course._id} value={course._id}>
              {course.code} — {course.title}
            </option>
          ))}
          <option value={addCourseOption}>+ Add a new course</option>
        </select>
      </label>
      {courseLoadError && (
        <p role="alert" className="text-sm text-red-600 sm:col-span-2">
          Could not load courses: {courseLoadError}
        </p>
      )}
      {addingCourse && (
        <>
          <p className="text-sm text-slate-600 dark:text-slate-300 sm:col-span-2">
            Add the course details below. It will be saved to the catalog and selected for this resource.
          </p>
          <label className="text-sm font-semibold">
            Course name
            <input required name="newCourseTitle" className="field" />
          </label>
          <label className="text-sm font-semibold">
            Course code
            <input required name="newCourseCode" className="field" />
          </label>
          <label className="text-sm font-semibold">
            Department
            <input name="newCourseDepartment" className="field" />
          </label>
          <label className="text-sm font-semibold">
            Instructor
            <input name="newCourseInstructor" className="field" />
          </label>
          <label className="text-sm font-semibold sm:col-span-2">
            Course description
            <textarea name="newCourseDescription" rows="2" className="field resize-y" />
          </label>
        </>
      )}
      <label className="text-sm font-semibold">
        Category
        <select name="category" className="field" defaultValue="notes">
          {resourceCategories.map(({ label, value }) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </label>
      <label className="text-sm font-semibold">
        File (PDF, Office document, or image; max 20 MB)
        <input
          required
          name="file"
          type="file"
          accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.jpg,.jpeg,.png,.webp,.gif"
          className="field"
        />
      </label>
      <label className="text-sm font-semibold sm:col-span-2">
        Resource description
        <textarea name="description" rows="3" className="field resize-y" />
      </label>
      {uploadError && (
        <p role="alert" className="text-sm text-red-600 sm:col-span-2">{uploadError}</p>
      )}
      {uploadNotice && (
        <p role="status" className="text-sm text-emerald-700 sm:col-span-2">{uploadNotice}</p>
      )}
      <button
        type="submit"
        disabled={uploading || coursesLoading}
        className="primary-button sm:col-span-2 disabled:opacity-60"
      >
        {uploading ? "Uploading..." : "Submit resource"}
      </button>
    </form>
  )
}

function ResourcesPage({ user, token, adminPage = false, onLoginRequired, onAdminUserUpdated }) {
  const [filter, setFilter] = useState("")
  const [query, setQuery] = useState("")
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [sortBy, setSortBy] = useState("date")
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 0 })
  const [resourceRefresh, setResourceRefresh] = useState(0)
  const [resourceList, setResourceList] = useState([])
  const [ratingPendingId, setRatingPendingId] = useState(null)
  const [ratingError, setRatingError] = useState(null)
  const [myResources, setMyResources] = useState([])
  const [myResourcesLoading, setMyResourcesLoading] = useState(false)
  const [myResourcesError, setMyResourcesError] = useState("")
  const [editingResourceId, setEditingResourceId] = useState(null)
  const [savingResource, setSavingResource] = useState(false)
  const [resourceManagementError, setResourceManagementError] = useState("")
  const [resourceManagementNotice, setResourceManagementNotice] = useState("")
  const [deletingResourceId, setDeletingResourceId] = useState(null)
  const [pendingResources, setPendingResources] = useState([])
  const [pendingResourcesLoading, setPendingResourcesLoading] = useState(false)
  const [pendingResourcesError, setPendingResourcesError] = useState("")
  const [reviewingResourceId, setReviewingResourceId] = useState(null)
  const [reviewNotice, setReviewNotice] = useState("")
  const [adminUsers, setAdminUsers] = useState([])
  const [adminUsersLoading, setAdminUsersLoading] = useState(false)
  const [adminUsersError, setAdminUsersError] = useState("")
  const [adminUsersNotice, setAdminUsersNotice] = useState("")
  const [editingAdminUserId, setEditingAdminUserId] = useState(null)
  const [savingAdminUserId, setSavingAdminUserId] = useState(null)
  const [deletingAdminUserId, setDeletingAdminUserId] = useState(null)
  const [courses, setCourses] = useState([])
  const [coursesLoading, setCoursesLoading] = useState(true)
  const [courseLoadError, setCourseLoadError] = useState("")
  const [courseError, setCourseError] = useState("")
  const [courseNotice, setCourseNotice] = useState("")
  const [creatingCourse, setCreatingCourse] = useState(false)
  const [editingCourseId, setEditingCourseId] = useState(null)
  const [savingCourseId, setSavingCourseId] = useState(null)
  const [deletingCourseId, setDeletingCourseId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [uploadError, setUploadError] = useState("")
  const [uploadNotice, setUploadNotice] = useState("")
  const [uploading, setUploading] = useState(false)
  const [selectedUploadCourse, setSelectedUploadCourse] = useState("")
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false)
  const uploadDialogRef = useRef(null)

  useEffect(() => {
    const dialog = uploadDialogRef.current
    if (!dialog) return
    if (uploadDialogOpen && !dialog.open) dialog.showModal()
    if (!uploadDialogOpen && dialog.open) dialog.close()
  }, [uploadDialogOpen])

  useEffect(() => {
    let active = true
    const params = new URLSearchParams()
    if (query.trim()) params.set("search", query.trim())
    if (filter) params.set("category", filter)
    params.set("page", String(page))
    params.set("limit", String(pageSize))
    params.set("sort", sortBy)
    setLoading(true)
    setError("")
    apiRequest(`/resources?${params}`, { token })
      .then(({ resources: result, pagination: resultPagination }) => {
        if (active) {
          setResourceList(result)
          setPagination(resultPagination)
          if (resultPagination.page !== page) setPage(resultPagination.page)
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [filter, page, pageSize, query, resourceRefresh, sortBy, token])

  useEffect(() => {
    if (!token) {
      setMyResources([])
      setMyResourcesLoading(false)
      setMyResourcesError("")
      return
    }

    let active = true
    setMyResourcesLoading(true)
    setMyResourcesError("")
    apiRequest("/resources/mine", { token })
      .then(({ resources: result }) => {
        if (active) setMyResources(result)
      })
      .catch((requestError) => {
        if (active) setMyResourcesError(requestError.message)
      })
      .finally(() => {
        if (active) setMyResourcesLoading(false)
      })
    return () => {
      active = false
    }
  }, [token])

  useEffect(() => {
    if (!token || user?.role !== "admin") {
      setPendingResources([])
      setPendingResourcesLoading(false)
      setPendingResourcesError("")
      return
    }

    let active = true
    setPendingResourcesLoading(true)
    setPendingResourcesError("")
    apiRequest("/admin/resources/pending", { token })
      .then(({ resources: result }) => {
        if (active) setPendingResources(result)
      })
      .catch((requestError) => {
        if (active) setPendingResourcesError(requestError.message)
      })
      .finally(() => {
        if (active) setPendingResourcesLoading(false)
      })
    return () => {
      active = false
    }
  }, [token, user?.role])

  useEffect(() => {
    if (!token || user?.role !== "admin") {
      setAdminUsers([])
      setAdminUsersLoading(false)
      setAdminUsersError("")
      return
    }

    let active = true
    setAdminUsersLoading(true)
    setAdminUsersError("")
    apiRequest("/admin/users", { token })
      .then(({ users: result }) => {
        if (active) setAdminUsers(result)
      })
      .catch((requestError) => {
        if (active) setAdminUsersError(requestError.message)
      })
      .finally(() => {
        if (active) setAdminUsersLoading(false)
      })
    return () => {
      active = false
    }
  }, [token, user?.role])

  useEffect(() => {
    let active = true
    apiRequest("/courses")
      .then(({ courses: result }) => {
        if (active) setCourses(result)
      })
      .catch((requestError) => {
        if (active) setCourseLoadError(requestError.message)
      })
      .finally(() => {
        if (active) setCoursesLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  async function reviewPendingResource(resourceId, status) {
    setReviewingResourceId(resourceId)
    setPendingResourcesError("")
    setReviewNotice("")
    try {
      await apiRequest(`/admin/resources/${resourceId}/review`, {
        method: "PATCH",
        token,
        body: JSON.stringify({ status }),
      })
      setPendingResources((currentResources) =>
        currentResources.filter((resource) => resource._id !== resourceId),
      )
      setReviewNotice(status === "approved" ? "Resource approved." : "Resource rejected.")
    } catch (requestError) {
      setPendingResourcesError(requestError.message)
    } finally {
      setReviewingResourceId(null)
    }
  }

  async function updateAdminUser(event, accountId) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const account = adminUsers.find((item) => item._id === accountId)
    if (!account) return
    const updatedFields = Object.fromEntries(formData)
    if (accountId === user?._id) updatedFields.role = account.role

    setSavingAdminUserId(accountId)
    setAdminUsersError("")
    setAdminUsersNotice("")
    try {
      const { user: updatedUser } = await apiRequest(`/admin/users/${accountId}`, {
        method: "PUT",
        token,
        body: JSON.stringify(updatedFields),
      })
      setAdminUsers((currentUsers) =>
        currentUsers.map((item) => item._id === accountId ? updatedUser : item),
      )
      if (accountId === user?._id) onAdminUserUpdated(updatedUser)
      setEditingAdminUserId(null)
      setAdminUsersNotice(`Updated ${updatedUser.name}'s account.`)
    } catch (requestError) {
      setAdminUsersError(requestError.message)
    } finally {
      setSavingAdminUserId(null)
    }
  }

  async function deleteAdminUser(account) {
    if (account._id === user?._id) return
    const confirmed = window.confirm(
      `Permanently delete ${account.name}'s account? Their uploaded resources and files will also be deleted.`,
    )
    if (!confirmed) return

    setDeletingAdminUserId(account._id)
    setAdminUsersError("")
    setAdminUsersNotice("")
    try {
      await apiRequest(`/admin/users/${account._id}`, { method: "DELETE", token })
      setAdminUsers((currentUsers) =>
        currentUsers.filter((item) => item._id !== account._id),
      )
      setAdminUsersNotice(`${account.name}'s account was deleted.`)
    } catch (requestError) {
      setAdminUsersError(requestError.message)
    } finally {
      setDeletingAdminUserId(null)
    }
  }

  async function submitCourse(event) {
    event.preventDefault()
    const form = event.currentTarget
    const formData = new FormData(form)
    setCreatingCourse(true)
    setCourseError("")
    setCourseNotice("")
    try {
      const { course } = await apiRequest("/courses", {
        method: "POST",
        token,
        body: JSON.stringify(Object.fromEntries(formData)),
      })
      setCourses((currentCourses) =>
        [...currentCourses, course].sort((a, b) => a.code.localeCompare(b.code)),
      )
      setCourseLoadError("")
      form.reset()
      setCourseNotice(`${course.code} was added.`)
    } catch (requestError) {
      setCourseError(requestError.message)
    } finally {
      setCreatingCourse(false)
    }
  }

  async function updateCourse(event, courseId) {
    event.preventDefault()
    const form = event.currentTarget
    setSavingCourseId(courseId)
    setCourseError("")
    setCourseNotice("")
    try {
      const { course } = await apiRequest(`/courses/${courseId}`, {
        method: "PUT",
        token,
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      })
      setCourses((currentCourses) =>
        currentCourses
          .map((item) => item._id === courseId ? course : item)
          .sort((a, b) => a.code.localeCompare(b.code)),
      )
      setEditingCourseId(null)
      setCourseNotice(`${course.code} was updated.`)
    } catch (requestError) {
      setCourseError(requestError.message)
    } finally {
      setSavingCourseId(null)
    }
  }

  async function deleteCourse(course) {
    if (!window.confirm(`Permanently delete ${course.code} — ${course.title} and all its resources?`)) {
      return
    }
    setDeletingCourseId(course._id)
    setCourseError("")
    setCourseNotice("")
    try {
      await apiRequest(`/courses/${course._id}`, { method: "DELETE", token })
      setCourses((currentCourses) =>
        currentCourses.filter((item) => item._id !== course._id),
      )
      setMyResources((currentResources) =>
        currentResources.filter((resource) => resource.course?._id !== course._id),
      )
      setCourseNotice(`${course.code} was deleted.`)
    } catch (requestError) {
      setCourseError(requestError.message)
    } finally {
      setDeletingCourseId(null)
    }
  }

  async function submitResource(event) {
    event.preventDefault()
    if (!user) {
      onLoginRequired()
      return
    }
    setUploading(true)
    setUploadError("")
    setUploadNotice("")
    const form = event.currentTarget
    const formData = new FormData(form)
    let newlyCreatedCourse
    try {
      if (formData.get("course") === addCourseOption) {
        const { course } = await apiRequest("/courses", {
          method: "POST",
          token,
          body: JSON.stringify({
            title: formData.get("newCourseTitle"),
            code: formData.get("newCourseCode"),
            department: formData.get("newCourseDepartment"),
            instructor: formData.get("newCourseInstructor"),
            description: formData.get("newCourseDescription"),
          }),
        })
        newlyCreatedCourse = course
        setCourses((currentCourses) =>
          [...currentCourses, course].sort((a, b) => a.code.localeCompare(b.code)),
        )
        setCourseLoadError("")
        setSelectedUploadCourse(course._id)
        formData.set("course", course._id)
        for (const field of [
          "newCourseTitle",
          "newCourseCode",
          "newCourseDepartment",
          "newCourseInstructor",
          "newCourseDescription",
        ]) {
          formData.delete(field)
        }
      }

      const { resource } = await apiRequest("/resources", {
        method: "POST",
        token,
        body: formData,
      })
      setMyResources((currentResources) => [resource, ...currentResources])
      form.reset()
      setSelectedUploadCourse("")
      setUploadNotice("Your resource was submitted for review.")
    } catch (requestError) {
      setUploadError(
        newlyCreatedCourse
          ? `${newlyCreatedCourse.code} was added, but the resource could not be uploaded: ${requestError.message}`
          : requestError.message,
      )
    } finally {
      setUploading(false)
    }
  }

  async function rateResource(resourceId, ratingValue) {
    if (!user || !token) {
      onLoginRequired()
      return
    }

    setRatingPendingId(resourceId)
    setRatingError(null)
    try {
      const { rating, summary } = await apiRequest(`/resources/${resourceId}/rate`, {
        method: "POST",
        token,
        body: JSON.stringify({ rating: ratingValue }),
      })
      setResourceList((currentResources) =>
        currentResources.map((resource) =>
          resource._id === resourceId
            ? {
                ...resource,
                myRating: rating.rating,
                averageRating: summary.average,
                ratingCount: summary.count,
              }
            : resource,
        ),
      )
      if (sortBy === "rating") {
        setResourceRefresh((currentRefresh) => currentRefresh + 1)
      }
    } catch (requestError) {
      setRatingError({ resourceId, message: requestError.message })
    } finally {
      setRatingPendingId(null)
    }
  }

  async function submitResourceUpdate(event, resourceId) {
    event.preventDefault()
    const form = event.currentTarget
    setSavingResource(true)
    setResourceManagementError("")
    setResourceManagementNotice("")
    try {
      const { resource } = await apiRequest(`/resources/${resourceId}`, {
        method: "PUT",
        token,
        body: new FormData(form),
      })
      setMyResources((currentResources) =>
        currentResources.map((item) => item._id === resourceId ? resource : item),
      )
      setResourceList((currentResources) =>
        currentResources.filter((item) => item._id !== resourceId),
      )
      setEditingResourceId(null)
      setResourceManagementNotice("Resource updated and submitted for review.")
    } catch (requestError) {
      setResourceManagementError(requestError.message)
    } finally {
      setSavingResource(false)
    }
  }

  async function deleteMyResource(resourceId) {
    if (!window.confirm("Delete this resource permanently?")) return
    setDeletingResourceId(resourceId)
    setResourceManagementError("")
    setResourceManagementNotice("")
    try {
      await apiRequest(`/resources/${resourceId}`, { method: "DELETE", token })
      setMyResources((currentResources) =>
        currentResources.filter((item) => item._id !== resourceId),
      )
      setResourceList((currentResources) =>
        currentResources.filter((item) => item._id !== resourceId),
      )
      setResourceManagementNotice("Resource deleted.")
    } catch (requestError) {
      setResourceManagementError(requestError.message)
    } finally {
      setDeletingResourceId(null)
    }
  }

  return (
    <main>
      <section className="container-page py-16 sm:py-20">
        <p className="eyebrow">{adminPage ? "Admin panel" : "Resource library"}</p>
        <h1 className="page-title">{adminPage ? "Manage Study Hub." : "Find what you need."}</h1>
        <p className="mt-4 max-w-2xl text-lg text-slate-600 dark:text-slate-300">
          {adminPage
            ? "Review submissions, manage courses, and handle your resource uploads."
            : "Curated academic material, organized for less searching and more learning."}
        </p>
        {adminPage && user?.role !== "admin" ? (
          <section className="mt-10 rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            {!user && token ? (
              <p role="status">Checking your admin access...</p>
            ) : !user ? (
              <>
                <p className="text-slate-600 dark:text-slate-300">Sign in with an admin account to open the admin panel.</p>
                <button type="button" onClick={onLoginRequired} className="primary-button mt-5">Log in</button>
              </>
            ) : (
              <p role="alert" className="text-red-600">You do not have permission to access the admin panel.</p>
            )}
          </section>
        ) : null}
        {adminPage && user?.role === "admin" && (
          <section
            id="admin-approvals"
            className="mt-10 scroll-mt-24 rounded-3xl border border-blue-200 bg-blue-50/70 p-6 dark:border-blue-900 dark:bg-blue-950/40 sm:p-8"
          >
            <p className="eyebrow">Admin tools</p>
            <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold">Pending resource approvals</h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  Review uploads before they appear in the public library.
                </p>
              </div>
              <span className="rounded-full bg-white px-3 py-1 text-sm font-semibold text-blue-700 dark:bg-slate-900 dark:text-blue-300">
                {pendingResources.length} pending
              </span>
            </div>
            <a
              href="#admin-users"
              className="mt-3 inline-flex text-sm font-semibold text-blue-700 hover:underline dark:text-blue-300"
            >
              Manage accounts
            </a>
            {pendingResourcesError && (
              <p role="alert" className="mt-4 text-sm text-red-600">
                {pendingResourcesError}
              </p>
            )}
            {reviewNotice && (
              <p role="status" className="mt-4 text-sm text-emerald-700 dark:text-emerald-400">
                {reviewNotice}
              </p>
            )}
            {pendingResourcesLoading ? (
              <p className="mt-5 text-slate-500">Loading pending resources...</p>
            ) : pendingResources.length === 0 && !pendingResourcesError ? (
              <p className="mt-5 text-slate-500">There are no resources awaiting review.</p>
            ) : (
              <div className="mt-5 grid gap-4 md:grid-cols-2">
                {pendingResources.map((resource) => (
                  <article
                    key={resource._id}
                    className="rounded-2xl border border-blue-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                  >
                    <p className="text-xs font-bold uppercase text-blue-600">
                      {resource.course?.code || "Course"}
                      {resource.course?.title ? ` · ${resource.course.title}` : ""}
                    </p>
                    <h3 className="mt-2 text-lg font-bold">{resource.title}</h3>
                    {resource.description && (
                      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                        {resource.description}
                      </p>
                    )}
                    <p className="mt-3 text-sm text-slate-500">
                      Uploaded by {resource.uploadedBy?.name || "Unknown user"}
                      {resource.uploadedBy?.email ? ` (${resource.uploadedBy.email})` : ""}
                    </p>
                    {resource.fileUrl && (
                      <a
                        href={resource.fileUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-3 inline-flex text-sm font-semibold text-blue-600 hover:underline"
                      >
                        Preview resource
                      </a>
                    )}
                    <div className="mt-4 flex flex-wrap gap-3">
                      <button
                        type="button"
                        disabled={reviewingResourceId !== null}
                        onClick={() => reviewPendingResource(resource._id, "approved")}
                        className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                      >
                        {reviewingResourceId === resource._id ? "Saving..." : "Approve"}
                      </button>
                      <button
                        type="button"
                        disabled={reviewingResourceId !== null}
                        onClick={() => reviewPendingResource(resource._id, "rejected")}
                        className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60 dark:border-red-900"
                      >
                        Reject
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
            <section
              id="admin-users"
              className="mt-10 border-t border-blue-200 pt-8 dark:border-blue-900"
            >
              <p className="eyebrow">Admin tools</p>
              <h3 className="mt-2 text-2xl font-bold">Manage accounts</h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                Edit account names, emails, and roles, or permanently delete accounts.
                Your own admin role and account cannot be deleted here.
              </p>
              {adminUsersError && (
                <p role="alert" className="mt-4 text-sm text-red-600">
                  {adminUsersError}
                </p>
              )}
              {adminUsersNotice && (
                <p role="status" className="mt-4 text-sm text-emerald-700 dark:text-emerald-400">
                  {adminUsersNotice}
                </p>
              )}
              {adminUsersLoading ? (
                <p className="mt-5 text-slate-500">Loading accounts...</p>
              ) : adminUsers.length === 0 && !adminUsersError ? (
                <p className="mt-5 text-slate-500">No accounts found.</p>
              ) : (
                <div className="mt-5 grid gap-4 md:grid-cols-2">
                  {adminUsers.map((account) => {
                    const isCurrentAccount = account._id === user?._id
                    const isEditing = editingAdminUserId === account._id
                    return (
                      <article
                        key={account._id}
                        className="rounded-2xl border border-blue-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h4 className="truncate font-bold">
                              {account.name}
                              {isCurrentAccount && (
                                <span className="ml-2 text-xs font-medium text-slate-500">
                                  (you)
                                </span>
                              )}
                            </h4>
                            <p className="mt-1 break-all text-sm text-slate-500">
                              {account.email}
                            </p>
                          </div>
                          <span className="shrink-0 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold capitalize text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            {account.role}
                          </span>
                        </div>
                        {isEditing ? (
                          <form
                            onSubmit={(event) => updateAdminUser(event, account._id)}
                            className="mt-5 grid gap-4 border-t border-slate-200 pt-5 dark:border-slate-800"
                          >
                            <label className="text-sm font-semibold">
                              Full name
                              <input
                                required
                                minLength="2"
                                maxLength="100"
                                name="name"
                                defaultValue={account.name}
                                className="field"
                              />
                            </label>
                            <label className="text-sm font-semibold">
                              Email
                              <input
                                required
                                type="email"
                                name="email"
                                defaultValue={account.email}
                                className="field"
                              />
                            </label>
                            <label className="text-sm font-semibold">
                              Role
                              <select
                                name="role"
                                defaultValue={account.role}
                                disabled={isCurrentAccount}
                                className="field"
                              >
                                <option value="student">Student</option>
                                <option value="admin">Admin</option>
                              </select>
                              {isCurrentAccount && (
                                <span className="mt-1 block text-xs font-normal text-slate-500">
                                  Your own admin role cannot be changed here.
                                </span>
                              )}
                            </label>
                            <div className="flex flex-wrap gap-3">
                              <button
                                type="submit"
                                disabled={savingAdminUserId !== null}
                                className="primary-button disabled:opacity-60"
                              >
                                {savingAdminUserId === account._id ? "Saving..." : "Save changes"}
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingAdminUserId(null)}
                                disabled={savingAdminUserId !== null}
                                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold dark:border-slate-700"
                              >
                                Cancel
                              </button>
                            </div>
                          </form>
                        ) : (
                          <div className="mt-4 flex flex-wrap gap-3">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingAdminUserId(account._id)
                                setAdminUsersError("")
                                setAdminUsersNotice("")
                              }}
                              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold hover:border-blue-500 hover:text-blue-600 dark:border-slate-700"
                            >
                              Edit account
                            </button>
                            {!isCurrentAccount && (
                              <button
                                type="button"
                                disabled={deletingAdminUserId !== null}
                                onClick={() => deleteAdminUser(account)}
                                className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60 dark:border-red-900"
                              >
                                {deletingAdminUserId === account._id ? "Deleting..." : "Delete account"}
                              </button>
                            )}
                          </div>
                        )}
                      </article>
                    )
                  })}
                </div>
              )}
            </section>
          </section>
        )}
        {!adminPage && (
        <>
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
              onChange={(event) => {
                setQuery(event.target.value)
                setPage(1)
              }}
              className="w-full bg-transparent py-4 outline-none placeholder:text-slate-400"
              placeholder="Search by title, course, or resource type..."
            />
          </div>
          <p aria-live="polite" className="mt-2 min-h-5 text-sm text-slate-500">
            {query.trim() && !loading && !error
              ? `${pagination.total} resource${pagination.total === 1 ? "" : "s"
              } found`
              : ""}
          </p>
        </div>
        <div className="mt-9 flex gap-2 overflow-x-auto pb-2">
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => {
                setFilter(category.value)
                setPage(1)
              }}
              aria-pressed={filter === category.value}
              className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${filter === category.value
                  ? "bg-blue-600 text-white"
                  : "border border-slate-200 dark:border-slate-700"
                }`}
            >
              {category.label}
            </button>
          ))}
        </div>
        <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
          <p aria-live="polite" className="text-sm text-slate-500">
            {pagination.total === 0
              ? loading ? "Loading results..." : "No results"
              : `Showing ${(pagination.page - 1) * pagination.limit + 1}–${Math.min(
                  pagination.page * pagination.limit,
                  pagination.total,
                )} of ${pagination.total}`}
          </p>
          <div className="flex flex-wrap gap-4">
            <label className="text-sm font-semibold">
              Results per page
              <select
                value={pageSize}
                onChange={(event) => {
                  setPageSize(Number(event.target.value))
                  setPage(1)
                }}
                className="field min-w-36"
              >
                {[10, 20, 50].map((size) => (
                  <option key={size} value={size}>{size}</option>
                ))}
              </select>
            </label>
            <label className="text-sm font-semibold">
              Sort by
              <select
                value={sortBy}
                onChange={(event) => {
                  setSortBy(event.target.value)
                  setPage(1)
                }}
                className="field min-w-40"
              >
                <option value="date">Newest first</option>
                <option value="name">Name A–Z</option>
                <option value="rating">Highest rated</option>
              </select>
            </label>
          </div>
        </div>
        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {resourceList.map((resource) => (
            <article
              key={resource._id}
              className="rounded-2xl border border-slate-200 bg-white p-6 transition hover:-translate-y-1 hover:shadow-xl dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex justify-between">
                <span
                  className="grid size-12 place-items-center rounded-2xl bg-blue-600 font-bold text-white"
                >
                  {resource.title.slice(0, 2).toUpperCase()}
                </span>
                <span className="text-xs font-bold text-slate-500">AVAILABLE</span>
              </div>
              <p className="mt-6 text-xs font-bold text-blue-600 uppercase">
                {resourceCategories.find(({ value }) => value === resource.category)?.label || "Other"}
              </p>
              <h2 className="mt-2 text-lg font-bold">{resource.title}</h2>
              <p className="mt-2 text-sm font-medium text-slate-500">
                {resource.course?.code || "Course"}
              </p>
              {resource.course?.title && (
                <p className="text-sm text-slate-500">{resource.course.title}</p>
              )}
              {resource.description && (
                <p className="mt-3 line-clamp-3 text-sm text-slate-500">{resource.description}</p>
              )}
              {resource.fileUrl && (
                <a
                  href={resource.fileUrl}
                  target="_blank"
                  rel="noreferrer"
                  download={resource.fileName || true}
                  className="mt-6 inline-flex rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  Download resource
                </a>
              )}
              <div className="mt-5 border-t border-slate-200 pt-4 dark:border-slate-800">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold">
                    {user ? "Your rating" : "Rate this resource"}
                  </p>
                  <div
                    role="group"
                    aria-label={`Rate ${resource.title}`}
                    className="flex"
                  >
                    {[1, 2, 3, 4, 5].map((value) => (
                      <button
                        key={value}
                        type="button"
                        aria-label={`Rate ${resource.title} ${value} out of 5 stars`}
                        aria-pressed={resource.myRating === value}
                        disabled={ratingPendingId === resource._id}
                        onClick={() => rateResource(resource._id, value)}
                        className={`px-0.5 text-2xl leading-none transition disabled:opacity-60 ${
                          resource.myRating >= value
                            ? "text-amber-400"
                            : "text-slate-300 hover:text-amber-300 dark:text-slate-600"
                        }`}
                      >
                        ★
                      </button>
                    ))}
                  </div>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {Number(resource.averageRating || 0).toFixed(1)} average · {resource.ratingCount || 0} ratings
                </p>
                {ratingError?.resourceId === resource._id && (
                  <p role="alert" className="mt-2 text-sm text-red-600">{ratingError.message}</p>
                )}
              </div>
            </article>
          ))}
          {loading && (
            <p className="text-slate-500 md:col-span-2 lg:col-span-3">Loading resources...</p>
          )}
          {error && (
            <p role="alert" className="text-red-600 md:col-span-2 lg:col-span-3">{error}</p>
          )}
          {!loading && !error && resourceList.length === 0 && (
            <p className="text-slate-500 md:col-span-2 lg:col-span-3">
              No resources match your search.
            </p>
          )}
        </div>
        {pagination.total > 0 && (
          <nav aria-label="Resource pages" className="mt-8 flex items-center justify-between gap-4">
            <button
              type="button"
              disabled={pagination.page <= 1 || loading}
              onClick={() => setPage(pagination.page - 1)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700"
            >
              Previous
            </button>
            <p className="text-sm text-slate-500">
              Page {pagination.page} of {pagination.totalPages}
            </p>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages || loading}
              onClick={() => setPage(pagination.page + 1)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700"
            >
              Next
            </button>
          </nav>
        )}
        </>
        )}
        {adminPage && user?.role === "admin" && (
        <>
        <section className="mt-10 rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 sm:p-8">
          <p className="eyebrow">Course catalog</p>
          <h2 className="mt-2 text-2xl font-bold">Add a course</h2>
          {!user ? (
            <div className="mt-4">
              <p className="text-slate-600 dark:text-slate-300">
                Sign in to add courses to the catalog.
              </p>
              <button
                type="button"
                onClick={onLoginRequired}
                className="primary-button mt-5"
              >
                Log in to add a course
              </button>
            </div>
          ) : (
            <form onSubmit={submitCourse} className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-semibold">
                Course name
                <input required name="title" className="field" />
              </label>
              <label className="text-sm font-semibold">
                Course code
                <input required name="code" className="field" />
              </label>
              <label className="text-sm font-semibold">
                Department
                <input name="department" className="field" />
              </label>
              <label className="text-sm font-semibold">
                Instructor
                <input name="instructor" className="field" />
              </label>
              <label className="text-sm font-semibold sm:col-span-2">
                Description
                <textarea name="description" rows="3" className="field resize-y" />
              </label>
              {courseError && (
                <p role="alert" className="text-sm text-red-600 sm:col-span-2">{courseError}</p>
              )}
              {courseNotice && (
                <p role="status" className="text-sm text-emerald-700 sm:col-span-2">{courseNotice}</p>
              )}
              <button
                type="submit"
                disabled={creatingCourse}
                className="primary-button sm:col-span-2 disabled:opacity-60"
              >
                {creatingCourse ? "Adding course..." : "Add course"}
              </button>
            </form>
          )}
          <div className="mt-8 border-t border-slate-200 pt-6 dark:border-slate-800">
            <h3 className="text-xl font-bold">Manage courses</h3>
            {coursesLoading ? (
              <p className="mt-4 text-slate-500">Loading courses...</p>
            ) : courseLoadError ? (
              <p role="alert" className="mt-4 text-sm text-red-600">{courseLoadError}</p>
            ) : courses.length === 0 ? (
              <p className="mt-4 text-slate-500">No courses have been added yet.</p>
            ) : (
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {courses.map((course) => (
                  <article key={course._id} className="rounded-2xl border border-slate-200 p-5 dark:border-slate-800">
                    {editingCourseId === course._id ? (
                      <form onSubmit={(event) => updateCourse(event, course._id)} className="grid gap-3">
                        <label className="text-sm font-semibold">Course name
                          <input required name="title" defaultValue={course.title} className="field" />
                        </label>
                        <label className="text-sm font-semibold">Course code
                          <input required name="code" defaultValue={course.code} className="field" />
                        </label>
                        <label className="text-sm font-semibold">Department
                          <input name="department" defaultValue={course.department} className="field" />
                        </label>
                        <label className="text-sm font-semibold">Instructor
                          <input name="instructor" defaultValue={course.instructor} className="field" />
                        </label>
                        <label className="text-sm font-semibold">Description
                          <textarea name="description" rows="3" defaultValue={course.description} className="field resize-y" />
                        </label>
                        <div className="flex flex-wrap gap-3">
                          <button type="submit" disabled={savingCourseId !== null} className="primary-button disabled:opacity-60">
                            {savingCourseId === course._id ? "Saving..." : "Save changes"}
                          </button>
                          <button type="button" onClick={() => setEditingCourseId(null)} disabled={savingCourseId !== null} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold dark:border-slate-700">
                            Cancel
                          </button>
                        </div>
                      </form>
                    ) : (
                      <>
                        <h4 className="font-bold">{course.code} — {course.title}</h4>
                        {(course.department || course.instructor) && (
                          <p className="mt-1 text-sm text-slate-500">
                            {[course.department, course.instructor].filter(Boolean).join(" · ")}
                          </p>
                        )}
                        {course.description && <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{course.description}</p>}
                        <div className="mt-4 flex flex-wrap gap-3">
                          <button type="button" onClick={() => { setEditingCourseId(course._id); setCourseError(""); setCourseNotice("") }} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold hover:border-blue-500 hover:text-blue-600 dark:border-slate-700">Edit course</button>
                          <button type="button" disabled={deletingCourseId !== null} onClick={() => deleteCourse(course)} className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60 dark:border-red-900">
                            {deletingCourseId === course._id ? "Deleting..." : "Delete course"}
                          </button>
                        </div>
                      </>
                    )}
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
        <section className="mt-16 rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 sm:p-8">
          <p className="eyebrow">Share study material</p>
          <h2 className="mt-2 text-2xl font-bold">Upload a resource</h2>
          <ResourceUploadForm
            user={user}
            courses={courses}
            coursesLoading={coursesLoading}
            courseLoadError={courseLoadError}
            selectedCourseId={selectedUploadCourse}
            onCourseChange={setSelectedUploadCourse}
            onSubmit={submitResource}
            uploadError={uploadError}
            uploadNotice={uploadNotice}
            uploading={uploading}
          />
        </section>
        {user && (
          <section className="mt-16">
            <p className="eyebrow">Your contributions</p>
            <h2 className="mt-2 text-2xl font-bold">My uploads</h2>
            {resourceManagementError && (
              <p role="alert" className="mt-4 text-sm text-red-600">
                {resourceManagementError}
              </p>
            )}
            {resourceManagementNotice && (
              <p role="status" className="mt-4 text-sm text-emerald-700">
                {resourceManagementNotice}
              </p>
            )}
            {myResourcesLoading && (
              <p className="mt-4 text-slate-500">Loading your uploads...</p>
            )}
            {myResourcesError && (
              <p role="alert" className="mt-4 text-sm text-red-600">{myResourcesError}</p>
            )}
            {!myResourcesLoading && !myResourcesError && myResources.length === 0 && (
              <p className="mt-4 text-slate-500">You haven’t uploaded any resources yet.</p>
            )}
            <div className="mt-5 grid gap-5 md:grid-cols-2">
              {myResources.map((resource) => (
                <article
                  key={resource._id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="font-bold">{resource.title}</h3>
                      <p className="mt-1 text-sm font-medium text-slate-500">
                        {resource.course?.code || "Course"}
                      </p>
                      {resource.course?.title && (
                        <p className="text-sm text-slate-500">{resource.course.title}</p>
                      )}
                    </div>
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold capitalize text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {resource.status}
                    </span>
                  </div>
                  <div className="mt-4 flex gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingResourceId(
                          editingResourceId === resource._id ? null : resource._id,
                        )
                        setResourceManagementError("")
                      }}
                      className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold hover:border-blue-500 hover:text-blue-600 dark:border-slate-700"
                    >
                      {editingResourceId === resource._id ? "Cancel edit" : "Edit"}
                    </button>
                    <button
                      type="button"
                      disabled={deletingResourceId === resource._id}
                      onClick={() => deleteMyResource(resource._id)}
                      className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60 dark:border-red-900"
                    >
                      {deletingResourceId === resource._id ? "Deleting..." : "Delete"}
                    </button>
                  </div>
                  {editingResourceId === resource._id && (
                    <form
                      onSubmit={(event) => submitResourceUpdate(event, resource._id)}
                      className="mt-5 grid gap-4 border-t border-slate-200 pt-5 dark:border-slate-800"
                    >
                      <label className="text-sm font-semibold">
                        Title
                        <input
                          required
                          name="title"
                          defaultValue={resource.title}
                          className="field"
                        />
                      </label>
                      <label className="text-sm font-semibold">
                        Course
                        <select
                          required
                          name="course"
                          defaultValue={resource.course?._id || ""}
                          className="field"
                        >
                          <option value="">Select a course</option>
                          {courses.map((course) => (
                            <option key={course._id} value={course._id}>
                              {course.code} — {course.title}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="text-sm font-semibold">
                        Category
                        <select
                          name="category"
                          defaultValue={resource.category}
                          className="field"
                        >
                          {resourceCategories.map(({ label, value }) => (
                            <option key={value} value={value}>{label}</option>
                          ))}
                        </select>
                      </label>
                      <label className="text-sm font-semibold">
                        Description
                        <textarea
                          name="description"
                          rows="3"
                          defaultValue={resource.description}
                          className="field resize-y"
                        />
                      </label>
                      <label className="text-sm font-semibold">
                        Replace file (optional)
                        <input
                          name="file"
                          type="file"
                          accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.jpg,.jpeg,.png,.webp,.gif"
                          className="field"
                        />
                      </label>
                      <button
                        type="submit"
                        disabled={savingResource}
                        className="primary-button disabled:opacity-60"
                      >
                        {savingResource ? "Saving..." : "Save changes"}
                      </button>
                    </form>
                  )}
                </article>
              ))}
            </div>
          </section>
        )}
        </>
        )}
      </section>
      {!adminPage && user && (
        <>
          <button
            type="button"
            aria-label="Add a resource"
            title="Add a resource"
            onClick={() => {
              setUploadError("")
              setUploadNotice("")
              setUploadDialogOpen(true)
            }}
            className="fixed right-6 bottom-6 z-40 grid size-14 place-items-center rounded-full bg-blue-600 text-white shadow-xl shadow-blue-600/30 transition hover:-translate-y-1 hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 sm:right-8 sm:bottom-8"
          >
            <span aria-hidden="true" className="text-4xl leading-none">+</span>
          </button>
          <dialog
            ref={uploadDialogRef}
            onClose={() => setUploadDialogOpen(false)}
            onClick={(event) => {
              if (event.target === uploadDialogRef.current) setUploadDialogOpen(false)
            }}
            className="m-auto max-h-[90vh] w-[calc(100%-2rem)] max-w-3xl overflow-y-auto rounded-3xl bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/60 dark:bg-slate-900 dark:text-white"
          >
            <section className="p-6 sm:p-8">
              <div className="mb-6 flex items-start justify-between gap-4">
                <div>
                  <p className="eyebrow">Share study material</p>
                  <h2 className="mt-2 text-2xl font-bold">Upload a resource</h2>
                </div>
                <button
                  type="button"
                  aria-label="Close upload form"
                  onClick={() => setUploadDialogOpen(false)}
                  className="grid size-9 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-500 hover:text-slate-900 dark:bg-slate-800 dark:text-slate-300"
                >
                  <Icon name="close" />
                </button>
              </div>
              <ResourceUploadForm
                user={user}
                courses={courses}
                coursesLoading={coursesLoading}
                courseLoadError={courseLoadError}
                selectedCourseId={selectedUploadCourse}
                onCourseChange={setSelectedUploadCourse}
                onSubmit={submitResource}
                uploadError={uploadError}
                uploadNotice={uploadNotice}
                uploading={uploading}
              />
            </section>
          </dialog>
        </>
      )}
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

function ContactPage({ user, token }) {
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" })
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState("")
  const [sending, setSending] = useState(false)

  useEffect(() => {
    setForm((current) => ({
      ...current,
      name: user?.name || "",
      email: user?.email || "",
    }))
  }, [user])

  async function handleSubmit(event) {
    event.preventDefault()
    setError("")
    setSending(true)
    try {
      await apiRequest("/contact", {
        method: "POST",
        token,
        body: JSON.stringify(form),
      })
      setSubmitted(true)
      setForm((current) => ({ ...current, subject: "", message: "" }))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSending(false)
    }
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
              <input
                required
                minLength={2}
                maxLength={100}
                className="field"
                placeholder="Your name"
                value={form.name}
                readOnly={Boolean(user)}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
              />
            </label>
            <label className="text-sm font-semibold">
              Email {user && <span className="font-normal text-slate-500">(your account email)</span>}
              <input
                required
                type="email"
                maxLength={254}
                className="field"
                placeholder="you@example.com"
                value={form.email}
                readOnly={Boolean(user)}
                onChange={(event) => setForm({ ...form, email: event.target.value })}
              />
            </label>
          </div>
          <label className="mt-5 block text-sm font-semibold">
            Subject
            <input
              required
              maxLength={160}
              className="field"
              placeholder="How can we help?"
              value={form.subject}
              onChange={(event) => setForm({ ...form, subject: event.target.value })}
            />
          </label>
          <label className="mt-5 block text-sm font-semibold">
            Message
            <textarea
              required
              rows="5"
              maxLength={5000}
              className="field resize-none"
              placeholder="Write your message..."
              value={form.message}
              onChange={(event) => setForm({ ...form, message: event.target.value })}
            />
          </label>
          {error && <p role="alert" className="mt-4 text-sm text-red-600">{error}</p>}
          {submitted && (
            <p role="status" className="mt-4 text-sm text-emerald-700">
              Message sent — thank you!
            </p>
          )}
          <button type="submit" disabled={sending} className="primary-button mt-5 w-full disabled:opacity-60">
            {sending ? "Sending..." : "Send message"}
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
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(() => localStorage.getItem("studyhub-token"))
  const [authMode, setAuthMode] = useState(() =>
    new URLSearchParams(window.location.search).has("resetToken")
      ? "reset-password"
      : null,
  )

  useEffect(() => {
    if (!token) return
    let active = true
    apiRequest("/auth/me", { token })
      .then(({ user: currentUser }) => {
        if (active) setUser(currentUser)
      })
      .catch(() => {
        if (active) {
          localStorage.removeItem("studyhub-token")
          setToken(null)
        }
      })
    return () => {
      active = false
    }
  }, [token])

  function handleLogin(result) {
    localStorage.setItem("studyhub-token", result.token)
    setToken(result.token)
    setUser(result.user)
  }

  function handleProfileUpdated(updatedUser) {
    setUser(updatedUser)
  }

  function handleLogout() {
    localStorage.removeItem("studyhub-token")
    setToken(null)
    setUser(null)
  }

  const pageContent =
    page === "resources"
      ? (
          <ResourcesPage
            user={user}
            token={token}
            onLoginRequired={() => setAuthMode("login")}
            onAdminUserUpdated={handleProfileUpdated}
          />
        )
      : page === "admin"
        ? (
            <ResourcesPage
              user={user}
              token={token}
              adminPage
              onLoginRequired={() => setAuthMode("login")}
              onAdminUserUpdated={handleProfileUpdated}
            />
          )
        : page === "about"
        ? <AboutPage />
        : page === "contact"
          ? <ContactPage user={user} token={token} />
          : <HomePage />

  function toggleTheme() {
    const nextDark = !dark
    setDark(nextDark)
    document.documentElement.classList.toggle("dark", nextDark)
    localStorage.setItem("study-hub-theme", nextDark ? "dark" : "light")
  }

  return (
    <div className="page-shell">
      <Header
        page={page}
        dark={dark}
        user={user}
        token={token}
        authMode={authMode}
        onAuthModeChange={setAuthMode}
        onLogin={handleLogin}
        onProfileUpdated={handleProfileUpdated}
        onLogout={handleLogout}
        onThemeToggle={toggleTheme}
      />
      {pageContent}
      <Footer />
    </div>
  )
}

export default App
