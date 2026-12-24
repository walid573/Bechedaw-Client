"use client"

import * as React from "react"
import {
  AlertCircle,
  Ban,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
  X,
} from "lucide-react"
import { toast } from "@/components/ui/toast"
import { useAuth } from "@/components/auth-provider"
import { UserAvatar } from "@/components/user-avatar"
import {
  fetchAdminUserDetail,
  fetchAdminUserOrders,
  fetchAdminUsers,
  updateAdminUserBan,
  updateAdminUserRole,
  type AdminUserItem,
  type AdminUserOrdersResponse,
  type AdminUserOrderItem,
  type AdminUserRole,
  type AdminUsersCounts,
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

function formatDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return "—"
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  })
}

function roleLabel(role: AdminUserRole): string {
  if (role === "user") return "BUYER"
  if (role === "seller") return "SELLER"
  return "ADMIN"
}

function RoleBadge({ role }: { role: AdminUserRole }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider",
        role === "admin"
          ? "bg-burgundy text-white"
          : role === "seller"
            ? "border border-[#E5D4CE] bg-[#FDF2EE] text-burgundy"
            : "border border-[#E8DCD7] bg-[#FAF6F4] text-charcoal/80",
      )}
    >
      {roleLabel(role)}
    </span>
  )
}

function AccountStatusBadge({ isBanned }: { isBanned: boolean }) {
  if (isBanned) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-red-700">
        BANNED
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50/70 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700">
      <span className="size-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
      ACTIVE
    </span>
  )
}

export function AdminUsersManager() {
  const { user: currentUser } = useAuth()

  const [users, setUsers] = React.useState<AdminUserItem[]>([])
  const [counts, setCounts] = React.useState<AdminUsersCounts>({
    total: 0,
    buyers: 0,
    sellers: 0,
    admins: 0,
  })
  const [page, setPage] = React.useState(1)
  const [totalPages, setTotalPages] = React.useState(1)
  const [total, setTotal] = React.useState(0)

  const [searchInput, setSearchInput] = React.useState("")
  const [debouncedSearch, setDebouncedSearch] = React.useState("")
  const [roleFilter, setRoleFilter] = React.useState<AdminUserRole | "">("")
  const [statusFilter, setStatusFilter] = React.useState<"true" | "false" | "">("")
  const [sortOrder, setSortOrder] = React.useState<"newest" | "oldest">("newest")

  const [loading, setLoading] = React.useState(true)
  const [fetching, setFetching] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  const [selectedUser, setSelectedUser] = React.useState<AdminUserItem | null>(null)
  const [detailLoading, setDetailLoading] = React.useState(false)
  const [userOrders, setUserOrders] = React.useState<AdminUserOrderItem[]>([])
  const [userOrdersMeta, setUserOrdersMeta] = React.useState<AdminUserOrdersResponse["meta"] | null>(null)
  const [userOrdersPage, setUserOrdersPage] = React.useState(1)
  const [userOrdersLoading, setUserOrdersLoading] = React.useState(false)
  const [userOrdersError, setUserOrdersError] = React.useState<string | null>(null)
  const [showUserOrders, setShowUserOrders] = React.useState(false)
  const ordersRequestRef = React.useRef(0)
  const [draftRole, setDraftRole] = React.useState<AdminUserRole>("user")
  const [confirmRoleTarget, setConfirmRoleTarget] = React.useState<{
    user: AdminUserItem
    nextRole: AdminUserRole
  } | null>(null)
  const [roleReason, setRoleReason] = React.useState("")
  const [mutatingRole, setMutatingRole] = React.useState(false)
  const [confirmBanTarget, setConfirmBanTarget] = React.useState<{
    user: AdminUserItem
    nextBanned: boolean
  } | null>(null)
  const [mutatingBan, setMutatingBan] = React.useState(false)

  React.useEffect(() => {
    if (searchInput === debouncedSearch) return
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput)
      setPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [searchInput, debouncedSearch])

  const loadUsers = React.useCallback(async () => {
    setFetching(true)
    setError(null)
    try {
      const res = await fetchAdminUsers({
        search: debouncedSearch,
        role: roleFilter,
        isBanned: statusFilter,
        sort: sortOrder,
        page,
        limit: PAGE_LIMIT,
      })
      setUsers(res.items)
      setCounts(res.meta.counts)
      setTotalPages(Math.max(1, res.meta.totalPages))
      setTotal(res.meta.total)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load users.")
    } finally {
      setLoading(false)
      setFetching(false)
    }
  }, [debouncedSearch, roleFilter, statusFilter, sortOrder, page])

  React.useEffect(() => {
    let active = true
    fetchAdminUsers({
      search: debouncedSearch,
      role: roleFilter,
      isBanned: statusFilter,
      sort: sortOrder,
      page,
      limit: PAGE_LIMIT,
    })
      .then((res) => {
        if (!active) return
        setError(null)
        setUsers(res.items)
        setCounts(res.meta.counts)
        setTotalPages(Math.max(1, res.meta.totalPages))
        setTotal(res.meta.total)
      })
      .catch((err) => {
        if (!active) return
        setError(err instanceof Error ? err.message : "Failed to load users.")
      })
      .finally(() => {
        if (active) {
          setLoading(false)
          setFetching(false)
        }
      })
    return () => {
      active = false
    }
  }, [debouncedSearch, roleFilter, statusFilter, sortOrder, page])

  function handlePageChange(nextPage: number) {
    if (fetching || nextPage === page || nextPage < 1 || nextPage > totalPages) return
    setFetching(true)
    setPage(nextPage)
  }

  async function handleOpenDetails(item: AdminUserItem) {
    ordersRequestRef.current += 1
    setSelectedUser(item)
    setDraftRole(item.role)
    setShowUserOrders(false)
    setUserOrders([])
    setUserOrdersMeta(null)
    setUserOrdersPage(1)
    setUserOrdersLoading(false)
    setUserOrdersError(null)
    setDetailLoading(true)
    try {
      const fresh = await fetchAdminUserDetail(item.id)
      setSelectedUser(fresh)
      setDraftRole(fresh.role)
    } catch {
      // Keep list summary if detail refresh fails transiently
    } finally {
      setDetailLoading(false)
    }
  }

  async function loadUserOrders(userId: string, page: number) {
    const requestId = ++ordersRequestRef.current
    setUserOrdersLoading(true)
    setUserOrdersError(null)
    try {
      const res = await fetchAdminUserOrders(userId, { page, limit: 8 })
      if (requestId !== ordersRequestRef.current) return
      setUserOrders(res.items)
      setUserOrdersMeta(res.meta)
      setUserOrdersPage(page)
    } catch (err) {
      if (requestId !== ordersRequestRef.current) return
      const message = err instanceof Error ? err.message : "Unable to load user orders."
      setUserOrdersError(message)
      setUserOrders([])
      setUserOrdersMeta(null)
      toast.add({
        title: "Failed to load orders",
        description: message,
        type: "error",
      })
    } finally {
      if (requestId === ordersRequestRef.current) {
        setUserOrdersLoading(false)
      }
    }
  }

  async function handleViewOrders(user: AdminUserItem) {
    if (showUserOrders) {
      ordersRequestRef.current += 1
      setShowUserOrders(false)
      setUserOrdersLoading(false)
      return
    }
    setUserOrders([])
    setUserOrdersMeta(null)
    setUserOrdersError(null)
    setUserOrdersPage(1)
    setShowUserOrders(true)
    await loadUserOrders(user.id, 1)
  }

  async function handleConfirmRoleChange() {
    if (!confirmRoleTarget || mutatingRole) return
    const requiresReason =
      confirmRoleTarget.nextRole === "seller" && confirmRoleTarget.user.role !== "seller"
    const trimmedReason = roleReason.trim()
    if (requiresReason && (trimmedReason.length < 3 || trimmedReason.length > 500)) {
      toast.add({
        title: "Reason required",
        description: "Please provide a 3–500 character reason for manual seller promotion.",
        type: "error",
      })
      return
    }
    setMutatingRole(true)
    try {
      const updated = await updateAdminUserRole(
        confirmRoleTarget.user.id,
        confirmRoleTarget.nextRole,
        requiresReason ? trimmedReason : undefined,
      )
      toast.add({
        title: "Role updated",
        description: `${updated.name}'s role is now ${roleLabel(updated.role)}.`,
        type: "success",
      })
      setConfirmRoleTarget(null)
      setRoleReason("")
      if (selectedUser?.id === updated.id) {
        setSelectedUser(updated)
        setDraftRole(updated.role)
      }
      await loadUsers()
    } catch (err) {
      toast.add({
        title: "Role update failed",
        description: err instanceof Error ? err.message : "Unable to update user role.",
        type: "error",
      })
    } finally {
      setMutatingRole(false)
    }
  }

  async function handleConfirmBan() {
    if (!confirmBanTarget || mutatingBan) return
    setMutatingBan(true)
    try {
      const updated = await updateAdminUserBan(
        confirmBanTarget.user.id,
        confirmBanTarget.nextBanned,
      )
      toast.add({
        title: confirmBanTarget.nextBanned ? "Account banned" : "Account unbanned",
        description: confirmBanTarget.nextBanned
          ? `${updated.name} has been banned.`
          : `${updated.name} has been unbanned.`,
        type: "success",
      })
      setConfirmBanTarget(null)
      if (selectedUser?.id === updated.id) {
        setSelectedUser(updated)
      }
      await loadUsers()
    } catch (err) {
      toast.add({
        title: "Update failed",
        description: err instanceof Error ? err.message : "Unable to update account status.",
        type: "error",
      })
    } finally {
      setMutatingBan(false)
    }
  }

  const isSelf = (u: AdminUserItem) =>
    Boolean(currentUser?.email && u.email.toLowerCase() === currentUser.email.toLowerCase())

  return (
    <div className="space-y-6">
      {/* Header */}
      <header>
        <h1
          className="text-2xl font-bold tracking-tight text-charcoal sm:text-[28px]"
         
        >
          User Management
        </h1>
        <p className="mt-1 text-sm text-[#8B8585]">
          View and manage registered marketplace users.
        </p>
      </header>

      {/* KPI Cards */}
      <section aria-label="User role summary">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#EFE2DC] bg-white p-5 shadow-[0_2px_10px_-4px_rgba(41,35,38,0.06)]">
            <p className="text-xs font-medium text-[#8B8585]">Total Users</p>
            <p
              className="mt-2 text-3xl font-bold text-charcoal"
             
            >
              {counts.total.toLocaleString()}
            </p>
          </div>
          <div className="rounded-2xl border border-[#EFE2DC] bg-white p-5 shadow-[0_2px_10px_-4px_rgba(41,35,38,0.06)]">
            <p className="text-xs font-medium text-[#8B8585]">Buyers</p>
            <p
              className="mt-2 text-3xl font-bold text-charcoal"
             
            >
              {counts.buyers.toLocaleString()}
            </p>
          </div>
          <div className="rounded-2xl border border-[#EFE2DC] bg-white p-5 shadow-[0_2px_10px_-4px_rgba(41,35,38,0.06)]">
            <p className="text-xs font-medium text-[#8B8585]">Sellers</p>
            <p
              className="mt-2 text-3xl font-bold text-burgundy"
             
            >
              {counts.sellers.toLocaleString()}
            </p>
          </div>
          <div className="rounded-2xl border border-[#EFE2DC] bg-white p-5 shadow-[0_2px_10px_-4px_rgba(41,35,38,0.06)]">
            <p className="text-xs font-medium text-[#8B8585]">Administrators</p>
            <p
              className="mt-2 text-3xl font-bold text-charcoal"
             
            >
              {counts.admins.toLocaleString()}
            </p>
          </div>
        </div>
      </section>

      {/* Filter Bar */}
      <section aria-label="Filter users">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8B8585]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search name or email..."
              aria-label="Search users by name or email"
              className={cn(
                "h-10 w-full rounded-xl border border-[#EFE2DC] bg-white pl-9 pr-3 text-xs text-charcoal placeholder:text-[#8B8585]",
                focusRing,
              )}
            />
          </div>

          <select
            value={roleFilter}
            onChange={(e) => {
              setFetching(true)
              setRoleFilter(e.target.value as AdminUserRole | "")
              setPage(1)
            }}
            aria-label="Filter by role"
            className={cn(
              "h-10 w-full rounded-xl border border-[#EFE2DC] bg-white px-3 text-xs font-medium text-charcoal",
              focusRing,
            )}
          >
            <option value="">All Roles</option>
            <option value="user">Buyers</option>
            <option value="seller">Sellers</option>
            <option value="admin">Administrators</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setFetching(true)
              setStatusFilter(e.target.value as "true" | "false" | "")
              setPage(1)
            }}
            aria-label="Filter by account status"
            className={cn(
              "h-10 w-full rounded-xl border border-[#EFE2DC] bg-white px-3 text-xs font-medium text-charcoal",
              focusRing,
            )}
          >
            <option value="">All Statuses</option>
            <option value="false">Active</option>
            <option value="true">Banned</option>
          </select>

          <select
            value={sortOrder}
            onChange={(e) => {
              setFetching(true)
              setSortOrder(e.target.value as "newest" | "oldest")
              setPage(1)
            }}
            aria-label="Sort users"
            className={cn(
              "h-10 w-full rounded-xl border border-[#EFE2DC] bg-white px-3 text-xs font-medium text-charcoal",
              focusRing,
            )}
          >
            <option value="newest">Newest registered</option>
            <option value="oldest">Oldest registered</option>
          </select>
        </div>
      </section>

      {/* Users Table / Cards */}
      <section aria-label="Registered users" className={DASHBOARD_DATA_MIN_HEIGHT}>
        {loading ? (
          <DashboardTableSkeleton rows={PAGE_LIMIT} />
        ) : error ? (
          <div className={cn("flex flex-col items-center justify-center rounded-2xl border border-red-200 bg-white p-8 text-center", DASHBOARD_DATA_MIN_HEIGHT)}>
            <AlertCircle className="size-8 text-red-600" aria-hidden="true" />
            <p className="mt-2 text-sm font-semibold text-charcoal">{error}</p>
            <button
              type="button"
              onClick={() => void loadUsers()}
              className={cn(
                "mt-4 inline-flex h-9 items-center gap-2 rounded-lg bg-burgundy px-4 text-xs font-semibold text-white hover:bg-burgundy/90",
                focusRing,
              )}
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              Retry
            </button>
          </div>
        ) : users.length === 0 ? (
          <div className={cn("flex flex-col items-center justify-center rounded-2xl border border-[#EFE2DC] bg-white p-10 text-center", DASHBOARD_DATA_MIN_HEIGHT)}>
            <Users className="size-9 text-peach" aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-charcoal">
              No matching users found
            </p>
            <p className="mt-1 text-xs text-[#8B8585]">
              Try adjusting your search or filter criteria.
            </p>
          </div>
        ) : (
          <div
            className={cn(
              "overflow-hidden rounded-2xl border border-[#EFE2DC] bg-white shadow-[0_2px_10px_-4px_rgba(41,35,38,0.06)] transition-opacity duration-150",
              fetching && "opacity-65",
            )}
          >
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#F3E7E2] text-[10px] font-bold uppercase tracking-[0.12em] text-[#8B8585]">
                    <th className="px-5 py-3.5">User</th>
                    <th className="px-4 py-3.5">Email</th>
                    <th className="px-4 py-3.5">Role</th>
                    <th className="px-4 py-3.5">Registration Date</th>
                    <th className="px-4 py-3.5">Account Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F5EAE5] text-sm">
                  {users.map((item) => (
                      <tr key={item.id} className="transition-colors hover:bg-warm-ivory/35">
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <UserAvatar
                              image={item.image}
                              name={item.name}
                              alt={item.name}
                              sizes="34px"
                              className="size-[34px] border border-[#EFE2DC]"
                              fallbackClassName="bg-warm-ivory text-xs font-bold"
                            />
                            <span className="font-semibold text-charcoal">{item.name}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#8B8585]">{item.email}</td>
                        <td className="px-4 py-3.5">
                          <RoleBadge role={item.role} />
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#8B8585]">
                          {formatDate(item.createdAt)}
                        </td>
                        <td className="px-4 py-3.5">
                          <AccountStatusBadge isBanned={item.isBanned} />
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => void handleOpenDetails(item)}
                            className={cn(
                              "inline-flex h-8 items-center rounded-lg border border-[#E8DCD7] bg-white px-3 text-xs font-semibold text-charcoal transition-colors hover:border-burgundy/30 hover:bg-warm-ivory",
                              focusRing,
                            )}
                          >
                            View Details
                          </button>
                        </td>
                      </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="divide-y divide-[#F5EAE5] md:hidden">
              {users.map((item) => (
                <div key={item.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <UserAvatar
                        image={item.image}
                        name={item.name}
                        alt={item.name}
                        sizes="36px"
                        className="size-9"
                        fallbackClassName="bg-warm-ivory text-xs font-bold"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-charcoal">
                          {item.name}
                        </p>
                        <p className="truncate text-xs text-[#8B8585]">{item.email}</p>
                      </div>
                    </div>
                    <RoleBadge role={item.role} />
                  </div>

                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <AccountStatusBadge isBanned={item.isBanned} />
                      <span className="text-[#8B8585]">{formatDate(item.createdAt)}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleOpenDetails(item)}
                      className={cn(
                        "inline-flex h-8 items-center rounded-lg border border-[#E8DCD7] bg-white px-3 text-xs font-semibold text-charcoal",
                        focusRing,
                      )}
                    >
                      View Details
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            <div className={cn(dashboardPaginationClass)}>
              <span>
                Showing page <strong className="text-charcoal">{page}</strong> of{" "}
                <strong className="text-charcoal">{totalPages}</strong> ({total} matching)
                {fetching && (
                  <span className="ml-2 inline-flex items-center gap-1 font-medium text-burgundy">
                    <RefreshCw className="size-3 animate-spin" aria-hidden="true" />
                    Loading...
                  </span>
                )}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={fetching || page <= 1}
                  onClick={() => handlePageChange(page - 1)}
                  className={cn(
                    "inline-flex h-8 items-center gap-1 rounded-lg border border-[#E8DCD7] bg-white px-3 font-semibold text-charcoal transition-colors hover:bg-warm-ivory disabled:cursor-not-allowed disabled:opacity-45",
                    focusRing,
                  )}
                >
                  <ChevronLeft className="size-3.5" aria-hidden="true" />
                  Previous
                </button>
                <button
                  type="button"
                  disabled={fetching || page >= totalPages}
                  onClick={() => handlePageChange(page + 1)}
                  className={cn(
                    "inline-flex h-8 items-center gap-1 rounded-lg border border-[#E8DCD7] bg-white px-3 font-semibold text-charcoal transition-colors hover:bg-warm-ivory disabled:cursor-not-allowed disabled:opacity-45",
                    focusRing,
                  )}
                >
                  Next
                  <ChevronRight className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* User Details Modal */}
      {selectedUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/45 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="user-detail-title"
        >
          <div className="flex max-h-[calc(100dvh-2rem)] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#EFE2DC] bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <UserAvatar
                  image={selectedUser.image}
                  name={selectedUser.name}
                  alt={selectedUser.name}
                  sizes="44px"
                  className="size-11"
                  fallbackClassName="bg-warm-ivory text-sm font-bold"
                />
                <div>
                  <h2
                    id="user-detail-title"
                    className="text-lg font-bold text-charcoal"
                   
                  >
                    {selectedUser.name}
                  </h2>
                  <p className="text-xs text-[#8B8585]">{selectedUser.email}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                aria-label="Close user details"
                className={cn(
                  "flex size-8 items-center justify-center rounded-lg text-[#8B8585] hover:bg-warm-ivory hover:text-burgundy",
                  focusRing,
                )}
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>

            {/* Scrollable middle: everything between the pinned header and the
                pinned footer, so long content can never push them out of view. */}
            <div className="min-h-0 flex-1 overflow-y-auto scrollbar-none">

            {detailLoading ? (
              <div className="my-6 h-24 animate-pulse rounded-xl bg-warm-ivory/80" />
            ) : (
              <dl className="mt-5 grid grid-cols-2 gap-3 rounded-xl border border-[#F3E7E2] bg-warm-ivory/40 p-4 text-xs">
                <div>
                  <dt className="text-[#8B8585]">Marketplace Role</dt>
                  <dd className="mt-1">
                    <RoleBadge role={selectedUser.role} />
                  </dd>
                </div>
                <div>
                  <dt className="text-[#8B8585]">Account Status</dt>
                  <dd className="mt-1">
                    <AccountStatusBadge isBanned={selectedUser.isBanned} />
                  </dd>
                </div>
                <div>
                  <dt className="text-[#8B8585]">Seller Status</dt>
                  <dd className="mt-1 font-semibold capitalize text-charcoal">
                    {selectedUser.sellerStatus}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#8B8585]">Registered</dt>
                  <dd className="mt-1 font-semibold text-charcoal">
                    {formatDate(selectedUser.createdAt)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#8B8585]">Phone</dt>
                  <dd className="mt-1 font-medium text-charcoal">
                    {selectedUser.phone || "Not provided"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#8B8585]">City</dt>
                  <dd className="mt-1 font-medium text-charcoal">
                    {selectedUser.city || "Not provided"}
                  </dd>
                </div>
              </dl>
            )}

            <div className="mt-4 rounded-xl border border-[#F3E7E2] bg-[#FAF6F4] p-4">
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-end sm:justify-between">
                <div className="flex-1">
                  <label
                    htmlFor="admin-user-role-select"
                    className="block text-[11px] font-semibold uppercase tracking-wider text-[#8B8585]"
                  >
                    Change Marketplace Role
                  </label>
                  <select
                    id="admin-user-role-select"
                    value={draftRole}
                    disabled={isSelf(selectedUser)}
                    onChange={(e) => setDraftRole(e.target.value as AdminUserRole)}
                    className={cn(
                      "mt-1.5 h-9 w-full rounded-lg border border-[#E8DCD7] bg-white px-3 text-xs font-semibold text-charcoal disabled:opacity-55",
                      focusRing,
                    )}
                  >
                    <option value="user">Buyer (user)</option>
                    <option value="seller">Seller (seller)</option>
                    <option value="admin">Administrator (admin)</option>
                  </select>
                </div>
                <button
                  type="button"
                  disabled={isSelf(selectedUser) || draftRole === selectedUser.role}
                  onClick={() => {
                    setRoleReason("")
                    setConfirmRoleTarget({
                      user: selectedUser,
                      nextRole: draftRole,
                    })
                  }}
                  className={cn(
                    "h-9 shrink-0 rounded-lg bg-burgundy px-4 text-xs font-semibold text-white hover:bg-burgundy/90 disabled:cursor-not-allowed disabled:opacity-45",
                    focusRing,
                  )}
                >
                  Update Role
                </button>
              </div>
              <p className="mt-2 text-[11px] text-[#8B8585]">
                {isSelf(selectedUser)
                  ? "You cannot change your own administrator role."
                  : "Promoting to Seller also approves their seller status. Demoting the last administrator is blocked."}
              </p>
            </div>

            <div className="mt-4 rounded-xl border border-[#F3E7E2] bg-white p-4">
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#8B8585]">
                    Order History
                  </p>
                  <p className="mt-0.5 text-sm text-charcoal/65">
                    {selectedUser.role === "seller"
                      ? "Orders placed by or fulfilled by this user"
                      : "Orders placed by this user"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleViewOrders(selectedUser)}
                  disabled={userOrdersLoading}
                  className={cn(
                    "h-9 shrink-0 rounded-lg bg-burgundy px-4 text-xs font-semibold text-white hover:bg-burgundy/90 disabled:cursor-not-allowed disabled:opacity-60",
                    focusRing,
                  )}
                >
                  {userOrdersLoading ? "Loading…" : showUserOrders ? "Hide Orders" : "View Orders"}
                </button>
              </div>

              {showUserOrders && (
                <div className="mt-4">
                  {userOrdersLoading ? (
                    <div className="space-y-3" aria-busy="true">
                      {[1, 2, 3].map((i) => (
                        <div key={i} className="animate-pulse rounded-lg border border-[#EFE2DC] bg-warm-ivory/40 p-3 h-16" />
                      ))}
                    </div>
                  ) : userOrdersError ? (
                    <div
                      role="alert"
                      className="flex flex-col items-center justify-center gap-2 rounded-lg border border-red-200 bg-red-50/60 px-4 py-6 text-center"
                    >
                      <AlertCircle className="size-5 text-red-600" aria-hidden="true" />
                      <p className="text-sm font-semibold text-red-700">
                        Couldn&apos;t load orders
                      </p>
                      <p className="text-xs text-red-600">{userOrdersError}</p>
                      <button
                        type="button"
                        onClick={() => void loadUserOrders(selectedUser.id, userOrdersPage)}
                        className="mt-1 inline-flex h-8 items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <RefreshCw className="size-3.5" aria-hidden="true" />
                        Retry
                      </button>
                    </div>
                  ) : userOrders.length === 0 ? (
                    <p className="text-sm text-center text-[#8B8585] py-6">
                      No orders found for this user.
                    </p>
                  ) : (
                    <>
                      <div className="max-h-[30dvh] scrollbar-none space-y-2 overflow-y-auto sm:max-h-[40dvh]">
                        {userOrders.map((order) => (
                          <div
                            key={order.id}
                            className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between rounded-lg border border-[#EFE2DC] bg-white p-3 text-xs"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="font-mono font-semibold text-charcoal">
                                {order.orderNumber}
                              </span>
                              <span className="text-[#8B8585]">·</span>
                              <span className="truncate font-medium text-charcoal max-w-[200px]">
                                {order.listingTitle}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 text-right">
                              <span className="font-semibold text-charcoal text-right">
                                {order.currency} {order.amount.toLocaleString()}
                              </span>
                              <span className="text-[#8B8585]">
                                {order.role === "buyer" ? "Buyer" : "Seller"}
                              </span>
                              {order.counterpartyName && (
                                <span className="text-[#8B8585]">
                                  vs. {order.counterpartyName}
                                </span>
                              )}
                              <span className="capitalize text-burgundy">
                                {order.orderStatus}
                              </span>
                              {order.paymentStatus && (
                                <span className="capitalize text-charcoal/75">
                                  {order.paymentStatus}
                                </span>
                              )}
                              <span className="whitespace-nowrap text-[#8B8585]">
                                {formatDate(order.createdAt)}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                      {userOrdersMeta && (
                        <div className="mt-3 flex items-center justify-between">
                          <p className="text-xs text-[#8B8585]">
                            Page {userOrdersMeta.page} of {userOrdersMeta.totalPages} —{" "}
                            {userOrdersMeta.total} order{userOrdersMeta.total === 1 ? "" : "s"}
                          </p>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              disabled={userOrdersPage <= 1 || userOrdersLoading}
                              onClick={() => loadUserOrders(selectedUser.id, userOrdersPage - 1)}
                              className={cn(
                                "h-8 rounded-lg border border-[#E8DCD7] bg-white px-3 text-xs font-semibold text-charcoal disabled:opacity-45 disabled:cursor-not-allowed",
                                focusRing,
                              )}
                            >
                              Prev
                            </button>
                            <button
                              type="button"
                              disabled={
                                userOrdersPage >= userOrdersMeta.totalPages || userOrdersLoading
                              }
                              onClick={() => loadUserOrders(selectedUser.id, userOrdersPage + 1)}
                              className={cn(
                                "h-8 rounded-lg border border-[#E8DCD7] bg-white px-3 text-xs font-semibold text-charcoal disabled:opacity-45 disabled:cursor-not-allowed",
                                focusRing,
                              )}
                            >
                              Next
                            </button>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>

            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              {selectedUser.role === "admin" || isSelf(selectedUser) ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8B8585]">
                  <ShieldCheck className="size-4 text-burgundy" aria-hidden="true" />
                  Administrator accounts cannot be banned here.
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    setConfirmBanTarget({
                      user: selectedUser,
                      nextBanned: !selectedUser.isBanned,
                    })
                  }
                  className={cn(
                    "inline-flex h-9 items-center gap-2 rounded-lg px-4 text-xs font-semibold transition-colors",
                    focusRing,
                    selectedUser.isBanned
                      ? "bg-emerald-700 text-white hover:bg-emerald-800"
                      : "border border-red-200 bg-red-50 text-red-700 hover:bg-red-100",
                  )}
                >
                  <Ban className="size-3.5" aria-hidden="true" />
                  {selectedUser.isBanned ? "Unban Account" : "Ban Account"}
                </button>
              )}

              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className={cn(
                  "ml-auto inline-flex h-9 items-center rounded-lg border border-[#E8DCD7] bg-white px-4 text-xs font-semibold text-charcoal hover:bg-warm-ivory",
                  focusRing,
                )}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Role Change Confirmation Dialog */}
      {confirmRoleTarget && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-charcoal/55 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="role-confirm-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#EFE2DC] bg-white p-6 shadow-2xl">
            <h3
              id="role-confirm-title"
              className="text-base font-bold text-charcoal"
             
            >
              Change User Role?
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#8B8585]">
              Update <strong className="text-charcoal">{confirmRoleTarget.user.name}</strong> (
              {confirmRoleTarget.user.email}) from{" "}
              <strong className="text-charcoal">{roleLabel(confirmRoleTarget.user.role)}</strong> to{" "}
              <strong className="text-burgundy">{roleLabel(confirmRoleTarget.nextRole)}</strong>?
              {confirmRoleTarget.nextRole === "seller" &&
                " Manual seller promotion bypasses the application queue and sets seller status to approved."}
            </p>
            {confirmRoleTarget.nextRole === "seller" &&
              confirmRoleTarget.user.role !== "seller" && (
                <div className="mt-3">
                  <label
                    htmlFor="admin-role-reason"
                    className="block text-[11px] font-semibold text-charcoal"
                  >
                    Reason for manual seller promotion (3–500 characters)
                  </label>
                  <textarea
                    id="admin-role-reason"
                    rows={2}
                    maxLength={500}
                    value={roleReason}
                    onChange={(e) => setRoleReason(e.target.value)}
                    placeholder="e.g., Verified offline partner onboarding..."
                    className={cn(
                      "mt-1.5 w-full rounded-lg border border-[#E8DCD7] bg-white p-2.5 text-xs text-charcoal placeholder:text-[#8B8585]",
                      focusRing,
                    )}
                  />
                </div>
              )}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={mutatingRole}
                onClick={() => {
                  setConfirmRoleTarget(null)
                  setRoleReason("")
                }}
                className={cn(
                  "h-9 rounded-lg border border-[#E8DCD7] bg-white px-4 text-xs font-semibold text-charcoal hover:bg-warm-ivory",
                  focusRing,
                )}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={
                  mutatingRole ||
                  (confirmRoleTarget.nextRole === "seller" &&
                    confirmRoleTarget.user.role !== "seller" &&
                    roleReason.trim().length < 3)
                }
                onClick={() => void handleConfirmRoleChange()}
                className={cn(
                  "h-9 rounded-lg bg-burgundy px-4 text-xs font-semibold text-white hover:bg-burgundy/90 disabled:opacity-50",
                  focusRing,
                )}
              >
                {mutatingRole ? "Updating..." : "Confirm Role Change"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Ban / Unban Confirmation Dialog */}
      {confirmBanTarget && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-charcoal/55 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ban-confirm-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#EFE2DC] bg-white p-6 shadow-2xl">
            <h3
              id="ban-confirm-title"
              className="text-base font-bold text-charcoal"
             
            >
              {confirmBanTarget.nextBanned ? "Ban User Account?" : "Unban User Account?"}
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#8B8585]">
              {confirmBanTarget.nextBanned
                ? `Banning ${confirmBanTarget.user.name} (${confirmBanTarget.user.email}) will immediately block them from accessing authenticated marketplace endpoints.`
                : `Unbanning ${confirmBanTarget.user.name} (${confirmBanTarget.user.email}) will restore their authenticated marketplace access.`}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={mutatingBan}
                onClick={() => setConfirmBanTarget(null)}
                className={cn(
                  "h-9 rounded-lg border border-[#E8DCD7] bg-white px-4 text-xs font-semibold text-charcoal hover:bg-warm-ivory",
                  focusRing,
                )}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={mutatingBan}
                onClick={() => void handleConfirmBan()}
                className={cn(
                  "h-9 rounded-lg px-4 text-xs font-semibold text-white disabled:opacity-50",
                  focusRing,
                  confirmBanTarget.nextBanned
                    ? "bg-red-700 hover:bg-red-800"
                    : "bg-emerald-700 hover:bg-emerald-800",
                )}
              >
                {mutatingBan
                  ? "Updating..."
                  : confirmBanTarget.nextBanned
                    ? "Confirm Ban"
                    : "Confirm Unban"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
