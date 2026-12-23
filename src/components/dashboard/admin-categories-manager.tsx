"use client"

import * as React from "react"
import { AdminCategoryToggle, AdminCategoryQuickToggle } from "./admin-category-toggle"
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  FolderPlus,
  Link2,
  Package,
  Pencil,
  RefreshCw,
  Search,
  SearchX,
  Tags,
  Trash2,
  X,
} from "lucide-react"
import Image from "next/image"
import { toast } from "@/components/ui/toast"
import {
  createAdminCategory,
  deleteAdminCategory,
  fetchAdminCategories,
  updateAdminCategory,
  uploadCategoryImage,
  type AdminCategoriesCounts,
  type AdminCategoryItem,
} from "@/lib/api/admin"
import { cn } from "@/lib/utils"
import {
  DASHBOARD_DATA_MIN_HEIGHT,
  dashboardPaginationClass,
  DashboardTableSkeleton,
} from "@/components/dashboard/dashboard-layout"

const PAGE_LIMIT = 10

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy focus-visible:ring-offset-2"

const fieldClass =
  "h-10 w-full rounded-lg border border-[#E8DCD7] bg-white px-3 text-sm text-charcoal outline-none transition-colors placeholder:text-[#B9AFAA] focus:border-burgundy/40 focus:ring-2 focus:ring-burgundy/10"

const secondaryButtonClass = cn(
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-[#E8DCD7] bg-white px-3.5 text-xs font-semibold text-charcoal transition-colors hover:border-burgundy/30 hover:bg-warm-ivory hover:text-burgundy",
  focusRing,
)

const dangerButtonClass = cn(
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-red-700 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-red-800 disabled:opacity-50",
  focusRing,
)

function formatDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return "—"
  return date.toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })
}

interface CategoryFormState {
  id: string | null
  name: string
  slug: string
  description: string
  image: string | null
  isActive: boolean
  /** Original slug, so the UI can warn only when it actually changes. */
  originalSlug: string
}

const EMPTY_FORM: CategoryFormState = {
  id: null,
  name: "",
  slug: "",
  description: "",
  image: null,
  isActive: true,
  originalSlug: "",
}

/** Mirrors the backend slug rule so the form can pre-validate before submitting. */
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export function AdminCategoriesManager() {
  const [categories, setCategories] = React.useState<AdminCategoryItem[]>([])
  const [counts, setCounts] = React.useState<AdminCategoriesCounts>({
    total: 0,
    deletable: 0,
    inUse: 0,
    active: 0,
    inactive: 0,
  })
  const [totalPages, setTotalPages] = React.useState(1)
  const [page, setPage] = React.useState(1)

  const [searchInput, setSearchInput] = React.useState("")
  const [debouncedSearch, setDebouncedSearch] = React.useState("")
  const [sortOrder, setSortOrder] = React.useState<"name_asc" | "newest">("name_asc")

  const [loading, setLoading] = React.useState(true)
  const [fetching, setFetching] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  const [form, setForm] = React.useState<CategoryFormState | null>(null)
  const [formError, setFormError] = React.useState<string | null>(null)
  const [saving, setSaving] = React.useState(false)
  const [deleteTarget, setDeleteTarget] = React.useState<AdminCategoryItem | null>(null)
  const [deleting, setDeleting] = React.useState(false)

  React.useEffect(() => {
    if (searchInput === debouncedSearch) return
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput)
      setPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [searchInput, debouncedSearch])

  React.useEffect(() => {
    let active = true

    async function load() {
      try {
        const res = await fetchAdminCategories({
          search: debouncedSearch,
          sort: sortOrder,
          page,
          limit: PAGE_LIMIT,
        })
        if (!active) return
        setCategories(res.items)
        setCounts(res.meta.counts)
        setTotalPages(Math.max(1, res.meta.totalPages))
        setError(null)
      } catch (err) {
        if (!active) return
        setError(err instanceof Error ? err.message : "Failed to load categories.")
      } finally {
        if (active) {
          setLoading(false)
          setFetching(false)
        }
      }
    }

    void load()
    return () => {
      active = false
    }
  }, [debouncedSearch, sortOrder, page])

  async function reload() {
    setFetching(true)
    try {
      const res = await fetchAdminCategories({
        search: debouncedSearch,
        sort: sortOrder,
        page,
        limit: PAGE_LIMIT,
      })
      setCategories(res.items)
      setCounts(res.meta.counts)
      setTotalPages(Math.max(1, res.meta.totalPages))
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load categories.")
    } finally {
      setFetching(false)
    }
  }

  function openCreate() {
    setFormError(null)
    setForm({ ...EMPTY_FORM })
  }

  function openEdit(category: AdminCategoryItem) {
    setFormError(null)
    setForm({
      id: category.id,
      name: category.name,
      slug: category.slug,
      description: category.description ?? "",
      image: category.image ?? null,
      isActive: category.isActive ?? true,
      originalSlug: category.slug,
    })
  }

  // Quick toggle state for inline UI updates
  const [togglingCategory, setTogglingCategory] = React.useState<string | null>(null)

  async function handleQuickToggle(category: AdminCategoryItem, targetActive: boolean) {
    if (togglingCategory) return // Prevent duplicate requests
    setTogglingCategory(category.id)
    try {
      const result = await quickToggleCategory(category.id, targetActive)
      if (result.success) {
        // Update local state immediately for better UX
        setCategories((prev) =>
          prev.map((c) =>
            c.id === category.id
              ? { ...c, isActive: targetActive, updatedAt: result.data.updatedAt }
              : c
          )
        )
        // Update counts immediately
        setCounts((prev) => ({
          ...prev,
          active: targetActive ? prev.active + 1 : prev.active - 1,
          inactive: targetActive ? prev.inactive - 1 : prev.inactive + 1,
        }))
        toast.add({
          title: targetActive ? "Category activated" : "Category deactivated",
          description: `"${category.name}" is now ${targetActive ? "visible" : "hidden"} in the seller form and public browse.`,
          type: "success",
        })
      } else {
        throw new Error(result.message)
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to toggle category."
      toast.add({ title: "Toggle failed", description: message, type: "error" })
    } finally {
      setTogglingCategory(null)
    }
  }


  function closeForm() {
    if (saving) return
    setForm(null)
    setFormError(null)
  }

  /** Client mirror of the backend validation for fast, accessible feedback. */
  function validateForm(state: CategoryFormState): string | null {
    const name = state.name.trim()
    if (name.length < 3 || name.length > 60) {
      return "Name must be between 3 and 60 characters."
    }
    const slug = state.slug.trim().toLowerCase()
    if (slug && !SLUG_PATTERN.test(slug)) {
      return "Slug may only contain lowercase letters, numbers and single dashes."
    }
    if (state.description.trim().length > 500) {
      return "Description must be 500 characters or fewer."
    }
    return null
  }

  async function handleSave(event: React.FormEvent) {
    event.preventDefault()
    if (!form || saving) return

    const validationError = validateForm(form)
    if (validationError) {
      setFormError(validationError)
      return
    }

    const slugChanged = form.id !== null && form.slug.trim().toLowerCase() !== form.originalSlug

    setSaving(true)
    setFormError(null)
    try {
      const payload: { name: string; slug?: string; description?: string; image?: string | null; isActive?: boolean } = {
        name: form.name.trim(),
      }
      if (form.slug.trim()) payload.slug = form.slug.trim().toLowerCase()
      if (form.description.trim()) payload.description = form.description.trim()
      if (form.image !== undefined) payload.image = form.image
      if (form.isActive !== undefined) payload.isActive = form.isActive

      if (form.id === null) {
        const created = await createAdminCategory(payload)
        toast.add({
          title: "Category created",
          description: `"${created.name}" is now available for new listings.`,
          type: "success",
        })
      } else {
        const updated = await updateAdminCategory(form.id, payload)
        toast.add({
          title: "Category updated",
          description: slugChanged
            ? `"${updated.name}" saved. The slug changed, so existing category links may need updating.`
            : `"${updated.name}" saved.`,
          type: "success",
        })
      }
      setForm(null)
      setPage(1)
      await reload()
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to save the category."
      setFormError(message)
      toast.add({ title: "Save failed", description: message, type: "error" })
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!deleteTarget || deleting) return
    setDeleting(true)
    try {
      await deleteAdminCategory(deleteTarget.id)
      toast.add({
        title: "Category deleted",
        description: `"${deleteTarget.name}" was removed.`,
        type: "success",
      })
      setDeleteTarget(null)
      await reload()
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to delete the category."
      toast.add({ title: "Delete failed", description: message, type: "error" })
      // Refresh the row so the reference counts stay accurate after a 409.
      setDeleteTarget(null)
      await reload()
    } finally {
      setDeleting(false)
    }
  }

  const deleteBlocked =
    deleteTarget !== null && (deleteTarget.listingCount > 0 || deleteTarget.childCategoryCount > 0)

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1
            className="text-2xl font-bold tracking-tight text-charcoal sm:text-[28px]"
           
          >
            Categories
          </h1>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-[#8B8585]">
            Manage the product categories sellers pick when creating listings. Categories that
            still have listings or sub-categories cannot be deleted.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className={cn(
            "inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-burgundy px-5 text-sm font-semibold text-white shadow-[0_12px_24px_-14px_rgba(112,45,60,0.9)] transition-colors hover:bg-burgundy/90 sm:self-auto",
            focusRing,
          )}
        >
          <FolderPlus className="size-4" aria-hidden="true" />
          New Category
        </button>
      </header>

      {/* Stat chips */}
      <section aria-label="Category overview" className="grid grid-cols-1 gap-4 sm:grid-cols-5">
        {[
          { label: "Total categories", value: counts.total, hint: "Across the marketplace" },
          {
            label: "Deletable now",
            value: counts.deletable,
            hint: "No listings or sub-categories",
          },
          { label: "In use", value: counts.inUse, hint: "Referenced and protected" },
          { label: "Active", value: counts.active ?? 0, hint: "Visible in browse & listings" },
          { label: "Inactive", value: counts.inactive ?? 0, hint: "Hidden from public" },
        ].map((chip) => (
          <div
            key={chip.label}
            className="rounded-2xl border border-[#EFE2DC] bg-white p-4 shadow-[0_2px_10px_-4px_rgba(41,35,38,0.06)]"
          >
            <p className="text-xs font-medium text-[#8B8585]">{chip.label}</p>
            <p
              className="mt-1 text-2xl font-bold tabular-nums text-charcoal"
             
            >
              {chip.value.toLocaleString("en-US")}
            </p>
            <p className="mt-0.5 text-[11px] text-[#8B8585]">{chip.hint}</p>
          </div>
        ))}
      </section>

      {/* Toolbar */}
      <section
        aria-label="Filter categories"
        className="rounded-2xl border border-[#EFE2DC] bg-white p-3 sm:p-4"
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:w-72">
            <label htmlFor="category-search" className="sr-only">
              Search categories
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8B8585]"
              aria-hidden="true"
            />
            <input
              id="category-search"
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search by name or slug…"
              autoComplete="off"
              className="h-10 w-full rounded-xl border border-[#E8DCD7] bg-white pl-9 pr-9 text-sm text-charcoal outline-none transition-colors placeholder:text-[#B9AFAA] focus:border-burgundy/40 focus:ring-2 focus:ring-burgundy/10 [&::-webkit-search-cancel-button]:appearance-none"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput("")}
                aria-label="Clear search"
                className={cn(
                  "absolute right-1.5 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-lg text-[#8B8585] hover:bg-warm-ivory hover:text-burgundy",
                  focusRing,
                )}
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="category-sort" className="text-xs font-semibold text-[#8B8585]">
              Sort
            </label>
            <select
              id="category-sort"
              value={sortOrder}
              onChange={(event) => {
                setSortOrder(event.target.value as "name_asc" | "newest")
                setPage(1)
              }}
              className={cn(fieldClass, "h-10 w-44 appearance-none")}
            >
              <option value="name_asc">Name (A → Z)</option>
              <option value="newest">Newest first</option>
            </select>
            <button
              type="button"
              onClick={() => void reload()}
              aria-label="Refresh categories"
              className={cn(secondaryButtonClass, "size-9 justify-center px-0")}
            >
              <RefreshCw className={cn("size-3.5", fetching && "animate-spin")} aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* Error */}
      {error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-2xl border border-[#F3D4CE] bg-[#fff2ee] px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 size-4 shrink-0 text-burgundy" aria-hidden="true" />
            <p className="text-sm text-charcoal">{error}</p>
          </div>
          <button
            type="button"
            onClick={() => void reload()}
            className={cn(
              "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-burgundy px-4 text-xs font-semibold text-white hover:bg-burgundy/90",
              focusRing,
            )}
          >
            <RefreshCw className="size-3.5" aria-hidden="true" />
            Retry
          </button>
        </div>
      )}

      {/* Table */}
      <section
        aria-label="Categories"
        className={cn(
          "flex flex-col rounded-2xl border border-[#EFE2DC] bg-white shadow-[0_2px_10px_-4px_rgba(41,35,38,0.06)]",
          DASHBOARD_DATA_MIN_HEIGHT,
        )}
      >
        {loading ? (
          <DashboardTableSkeleton rows={6} rowClassName="h-[76px]" />
        ) : categories.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center p-12 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-warm-ivory text-burgundy">
              {debouncedSearch ? <SearchX className="size-5" /> : <Tags className="size-5" />}
            </span>
            <p className="mt-4 text-sm font-bold text-charcoal">
              {debouncedSearch ? "No categories match your search" : "No categories yet"}
            </p>
            <p className="mx-auto mt-1.5 max-w-sm text-xs leading-5 text-[#8B8585]">
              {debouncedSearch
                ? "Try a different name or slug, or clear the search to see all categories."
                : "Create the first category so sellers can classify their listings."}
            </p>
            {!debouncedSearch && (
              <button
                type="button"
                onClick={openCreate}
                className={cn(
                  "mt-5 inline-flex h-10 items-center gap-1.5 rounded-xl bg-burgundy px-4 text-xs font-semibold text-white hover:bg-burgundy/90",
                  focusRing,
                )}
              >
                <FolderPlus className="size-4" aria-hidden="true" />
                New Category
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead>
                  <tr className="border-b border-[#F1E4DF] text-[11px] uppercase tracking-wider text-[#8B8585]">
                    <th scope="col" className="px-5 py-3 font-semibold">
                      Category
                    </th>
                    <th scope="col" className="px-5 py-3 font-semibold">
                      Slug
                    </th>
                    <th scope="col" className="px-5 py-3 font-semibold">
                      Image
                    </th>
                    <th scope="col" className="px-5 py-3 font-semibold">
                      Active
                    </th>
                    <th scope="col" className="px-5 py-3 font-semibold">
                      Listings
                    </th>
                    <th scope="col" className="px-5 py-3 font-semibold">
                      Sub-categories
                    </th>
                    <th scope="col" className="px-5 py-3 font-semibold">
                      Created
                    </th>
                    <th scope="col" className="px-5 py-3 text-right font-semibold">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F5EAE5]">
                  {categories.map((category) => {
                    const protectedCategory =
                      category.listingCount > 0 || category.childCategoryCount > 0
                    return (
                      <tr key={category.id} className="align-middle">
                        <td className="max-w-[260px] px-5 py-3.5">
                          <p className="truncate text-sm font-semibold text-charcoal">
                            {category.name}
                          </p>
                          {category.description && (
                            <p className="mt-0.5 truncate text-xs text-[#8B8585]">
                              {category.description}
                            </p>
                          )}
                        </td>
                        <td className="px-5 py-3.5">
                          <code className="rounded bg-warm-ivory px-1.5 py-0.5 text-xs text-burgundy">
                            {category.slug}
                          </code>
                        </td>
                        <td className="px-5 py-3.5">
                          {category.image ? (
                            <Image
                              src={category.image}
                              alt=""
                              width={40}
                              height={40}
                              className="rounded-lg object-cover border border-[#E8DCD7]"
                            />
                          ) : (
                            <span className="text-xs text-[#8B8585]">—</span>
                          )}
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-2">
                            <AdminCategoryQuickToggle
                              category={{
                                id: category.id,
                                name: category.name,
                                isActive: category.isActive ?? true,
                              }}
                              onSuccess={(newActive) => {
                                // Update local state immediately
                                setCategories((prev) =>
                                  prev.map((c) => (c.id === category.id ? { ...c, isActive: newActive } : c))
                                )
                                // Update counts immediately
                                setCounts((prev) => ({
                                  ...prev,
                                  active: newActive ? prev.active + 1 : prev.active - 1,
                                  inactive: newActive ? prev.inactive - 1 : prev.inactive + 1,
                                }))
                              }}
                              onError={(message) => {
                                // Refresh if needed
                                void reload()
                              }}
                            />
                            <button
                              type="button"
                              onClick={() => openEdit(category)}
                              aria-label={`Edit ${category.name}`}
                              className={cn(secondaryButtonClass, "h-9")}
                            >
                              <Pencil className="size-3.5" aria-hidden="true" />
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(category)}
                              aria-label={`Delete ${category.name}`}
                              disabled={protectedCategory}
                              title={
                                protectedCategory
                                  ? "This category is referenced by listings or sub-categories"
                                  : undefined
                              }
                              className={cn(
                                dangerButtonClass,
                                "disabled:cursor-not-allowed disabled:opacity-40",
                              )}
                            >
                              <Trash2 className="size-3.5" aria-hidden="true" />
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            <div className={cn(dashboardPaginationClass, "mt-auto")}>
              <span role="status" aria-live="polite">
                Page {page} of {totalPages} · {counts.total}{" "}
                {counts.total === 1 ? "category" : "categories"}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1 || fetching}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  className={cn(
                    "inline-flex h-8 items-center gap-1 rounded-lg border border-[#E8DCD7] px-3 font-semibold text-charcoal hover:bg-warm-ivory disabled:cursor-not-allowed disabled:opacity-45",
                    focusRing,
                  )}
                >
                  <ChevronLeft className="size-3.5" aria-hidden="true" />
                  Prev
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages || fetching}
                  onClick={() => setPage((current) => current + 1)}
                  className={cn(
                    "inline-flex h-8 items-center gap-1 rounded-lg border border-[#E8DCD7] px-3 font-semibold text-charcoal hover:bg-warm-ivory disabled:cursor-not-allowed disabled:opacity-45",
                    focusRing,
                  )}
                >
                  Next
                  <ChevronRight className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      {/* Create / Edit dialog */}
      {form && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-charcoal/55 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="category-form-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#EFE2DC] bg-white p-6 shadow-2xl">
            <h3
              id="category-form-title"
              className="text-base font-bold text-charcoal"
             
            >
              {form.id === null ? "New Category" : "Edit Category"}
            </h3>
            <p className="mt-1 text-xs text-[#8B8585]">
              {form.id === null
                ? "Categories appear in the seller listing form and in Browse filters."
                : "Rename safely - listings keep their category. Changing the slug changes category URLs."}
            </p>

            <form onSubmit={handleSave} className="mt-4 space-y-3.5">
              <div>
                <label htmlFor="category-name" className="mb-1 block text-xs font-semibold text-charcoal">
                  Name <span className="text-burgundy">*</span>
                </label>
                <input
                  id="category-name"
                  value={form.name}
                  onChange={(event) => setForm({ ...form, name: event.target.value })}
                  maxLength={60}
                  required
                  placeholder="e.g. Electronics"
                  autoFocus
                  className={fieldClass}
                />
              </div>

              <div>
                <label htmlFor="category-slug" className="mb-1 block text-xs font-semibold text-charcoal">
                  Slug
                </label>
                <input
                  id="category-slug"
                  value={form.slug}
                  onChange={(event) => setForm({ ...form, slug: event.target.value })}
                  maxLength={80}
                  placeholder="auto-generated from the name"
                  className={cn(fieldClass, "font-mono text-xs")}
                />
                {form.id !== null && form.slug.trim().toLowerCase() !== form.originalSlug && (
                  <p className="mt-1 text-[11px] leading-4 text-burgundy">
                    Warning: changing the slug changes the category&apos;s public URL. Old links
                    will show no listings until updated.
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="category-description"
                  className="mb-1 block text-xs font-semibold text-charcoal"
                >
                  Description
                </label>
                <textarea
                  id="category-description"
                  value={form.description}
                  onChange={(event) => setForm({ ...form, description: event.target.value })}
                  maxLength={500}
                  rows={3}
                  placeholder="Optional short description shown to sellers"
                  className={cn(fieldClass, "h-20 resize-none py-2")}
                />
                <p className="mt-1 text-right text-[11px] text-[#8B8585]">
                  {form.description.trim().length}/500
                </p>
              </div>

              <div>
                <label htmlFor="category-image" className="mb-1 block text-xs font-semibold text-charcoal">
                  Category Image
                </label>
                <div className="relative">
                  <input
                    id="category-image"
                    type="file"
                    accept="image/*"
                    onChange={async (event) => {
                      const file = event.target.files?.[0]
                      if (!file) return
                      if (file.size > 2 * 1024 * 1024) {
                        setFormError("Image must be 2MB or smaller.")
                        return
                      }
                      setFormError(null)
                      try {
                        const uploaded = await uploadCategoryImage(file)
                        setForm({ ...form, image: uploaded.url })
                      } catch (err) {
                        const message = err instanceof Error ? err.message : "Image upload failed."
                        setFormError(message)
                      }
                    }}
                    className={cn(fieldClass, "cursor-pointer")}
                  />
                  {form.image && (
                    <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-2">
                      <Image
                        src={form.image}
                        alt=""
                        width={40}
                        height={40}
                        className="rounded-lg object-cover border border-[#E8DCD7]"
                      />
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, image: null })}
                        className="rounded text-xs text-charcoal/55 hover:text-burgundy"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </div>
                <p className="mt-1 text-xs text-[#8B8585]">
                  Optional — displayed in browse filters and admin tables.
                </p>
              </div>

              <div>
                <label className="flex items-center gap-2 text-xs font-semibold text-charcoal cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(event) => setForm({ ...form, isActive: event.target.checked })}
                    className="size-4 rounded border-[#E8DCD7] text-burgundy focus:ring-burgundy"
                  />
                  Active — visible in seller listing form and public browse
                </label>
              </div>

              {formError && (
                <div role="alert" className="rounded-lg bg-[#fff2ee] px-3 py-2">
                  <p className="text-xs text-burgundy">{formError}</p>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={closeForm}
                  disabled={saving}
                  className={cn(secondaryButtonClass, "h-9")}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className={cn(
                    "inline-flex h-9 items-center justify-center rounded-lg bg-burgundy px-4 text-xs font-semibold text-white transition-colors hover:bg-burgundy/90 disabled:opacity-50",
                    focusRing,
                  )}
                >
                  {saving ? "Saving…" : form.id === null ? "Create Category" : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete confirmation */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-charcoal/55 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-category-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#EFE2DC] bg-white p-6 shadow-2xl">
            <h3
              id="delete-category-title"
              className="text-base font-bold text-charcoal"
             
            >
              Delete Category
            </h3>
            {deleteBlocked ? (
              <>
                <p className="mt-2 text-sm leading-6 text-charcoal/80">
                  <strong>{deleteTarget.name}</strong> cannot be deleted because it is still
                  referenced.
                </p>
                <ul className="mt-2 space-y-1 text-xs text-charcoal/70">
                  {deleteTarget.listingCount > 0 && (
                    <li>
                      {deleteTarget.listingCount.toLocaleString("en-US")}{" "}
                      {deleteTarget.listingCount === 1 ? "listing references" : "listings reference"}{" "}
                      it
                    </li>
                  )}
                  {deleteTarget.childCategoryCount > 0 && (
                    <li>
                      {deleteTarget.childCategoryCount.toLocaleString("en-US")}{" "}
                      {deleteTarget.childCategoryCount === 1
                        ? "sub-category references"
                        : "sub-categories reference"}{" "}
                      it
                    </li>
                  )}
                </ul>
                <p className="mt-2 text-xs leading-5 text-[#8B8585]">
                  Move or remove those listings first. Bechedaw never reassigns or deletes them
                  automatically.
                </p>
                <div className="mt-4 flex justify-end">
                  <button type="button" onClick={() => setDeleteTarget(null)} className={cn(secondaryButtonClass, "h-9")}>
                    Understood
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="mt-2 text-sm leading-6 text-charcoal/80">
                  Delete <strong>{deleteTarget.name}</strong>? This cannot be undone.
                </p>
                <p className="mt-2 text-xs leading-5 text-[#8B8585]">
                  This category is not referenced by any listings or sub-categories.
                </p>
                <div className="mt-4 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(null)}
                    disabled={deleting}
                    className={cn(secondaryButtonClass, "h-9")}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete()}
                    disabled={deleting}
                    className={dangerButtonClass}
                  >
                    {deleting ? "Deleting…" : "Confirm Delete"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
