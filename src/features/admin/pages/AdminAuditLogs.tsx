import { useState } from "react";
import { FiList, FiX, FiRotateCcw } from "react-icons/fi";
import { useAdminAuditLog, useAdminAuditLogs } from "@/features/admin/hooks/useAdmin";
import type { AuditLogEntry, AuditOutcome } from "@/types";

const PAGE_SIZE = 25;

const OUTCOME_BADGE: Record<AuditOutcome, string> = {
    success: "bg-green-50 text-green-700",
    failure: "bg-red-50 text-red-700",
    denied: "bg-amber-50 text-amber-700",
};

const inputCls =
    "bg-white border border-neutral-200 rounded-lg px-3 py-2 text-sm font-poppins text-neutral-700 shadow-sm outline-none focus:border-primary-300 focus:ring-2 focus:ring-primary-100";

const th = "px-4 py-3 text-xs font-bold font-poppins text-neutral-400 uppercase tracking-wider whitespace-nowrap";

function formatWhen(iso: string) {
    const d = new Date(iso);
    return Number.isNaN(d.getTime())
        ? iso
        : d.toLocaleString(undefined, { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", second: "2-digit" });
}

/** Local start/end of a chosen day as ISO timestamps. */
const dayStart = (d: string) => new Date(`${d}T00:00:00`).toISOString();
const dayEnd = (d: string) => new Date(`${d}T23:59:59.999`).toISOString();

function show(value: unknown) {
    if (value === null || value === undefined) return "—";
    return typeof value === "object" ? JSON.stringify(value) : String(value);
}

function Detail({ entry, onClose }: { entry: AuditLogEntry; onClose: () => void }) {
    // The list row is shown straight away; the detail endpoint fills in anything the list leaves out.
    const { data: full } = useAdminAuditLog(entry.id);
    const e = full ?? entry;
    const { changes, ...otherMeta } = e.metadata ?? {};
    const hasOther = Object.keys(otherMeta).length > 0;

    const rows: [string, string][] = [
        ["When", formatWhen(e.createdAt)],
        ["Action", e.action],
        ["Outcome", e.outcome],
        ["Actor", e.actorUserId !== null ? `User ${e.actorUserId}${e.actorRole ? ` (${e.actorRole})` : ""}` : "Anonymous"],
        ["Target", e.entityType ? `${e.entityType}${e.entityId !== null ? ` #${e.entityId}` : ""}` : "—"],
        ["IP address", e.ip ?? "—"],
        ["Request ID", e.requestId ?? "—"],
        ["Browser", e.userAgent ?? "—"],
    ];

    return (
        <div className="fixed inset-0 z-50 flex justify-end bg-neutral-900/40" onClick={onClose}>
            <aside
                role="dialog"
                aria-modal="true"
                aria-label="Audit log entry"
                className="h-full w-full max-w-lg overflow-y-auto bg-white p-6 shadow-xl"
                onClick={(ev) => ev.stopPropagation()}
            >
                <div className="mb-5 flex items-start justify-between gap-3">
                    <h2 className="font-archivo text-xl font-bold text-neutral-900">Log entry #{String(e.id)}</h2>
                    <button onClick={onClose} aria-label="Close" className="grid h-10 w-10 place-items-center rounded-full text-neutral-500 hover:bg-neutral-100">
                        <FiX className="h-5 w-5" />
                    </button>
                </div>

                <dl className="space-y-3">
                    {rows.map(([label, value]) => (
                        <div key={label}>
                            <dt className="font-poppins text-xs font-bold uppercase tracking-wider text-neutral-400">{label}</dt>
                            <dd className="mt-0.5 break-words font-poppins text-sm text-neutral-900">{value}</dd>
                        </div>
                    ))}
                </dl>

                {changes && Object.keys(changes).length > 0 && (
                    <div className="mt-6">
                        <h3 className="mb-2 font-poppins text-xs font-bold uppercase tracking-wider text-neutral-400">What changed</h3>
                        <div className="overflow-hidden rounded-xl border border-neutral-200">
                            <table className="w-full text-left font-poppins text-sm">
                                <thead className="bg-neutral-50 text-xs text-neutral-500">
                                    <tr>
                                        <th className="px-3 py-2 font-semibold">Field</th>
                                        <th className="px-3 py-2 font-semibold">From</th>
                                        <th className="px-3 py-2 font-semibold">To</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-neutral-100">
                                    {Object.entries(changes).map(([field, c]) => (
                                        <tr key={field}>
                                            <td className="px-3 py-2 font-semibold text-neutral-800">{field}</td>
                                            <td className="break-all px-3 py-2 text-red-700">{show(c.from)}</td>
                                            <td className="break-all px-3 py-2 text-green-700">{show(c.to)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {hasOther && (
                    <div className="mt-6">
                        <h3 className="mb-2 font-poppins text-xs font-bold uppercase tracking-wider text-neutral-400">Other details</h3>
                        <pre className="overflow-x-auto rounded-xl bg-neutral-50 p-3 text-xs text-neutral-700">{JSON.stringify(otherMeta, null, 2)}</pre>
                    </div>
                )}
            </aside>
        </div>
    );
}

function AdminAuditLogs() {
    const [action, setAction] = useState("");
    const [outcome, setOutcome] = useState<"" | AuditOutcome>("");
    const [entityType, setEntityType] = useState("");
    const [actorUserId, setActorUserId] = useState("");
    const [requestId, setRequestId] = useState("");
    const [from, setFrom] = useState("");
    const [to, setTo] = useState("");
    const [page, setPage] = useState(1);
    const [selected, setSelected] = useState<AuditLogEntry | null>(null);

    const filtersActive = !!(action || outcome || entityType || actorUserId || requestId || from || to);
    // Changing any filter returns to the first page.
    const setFilter = <T,>(setter: (v: T) => void) => (v: T) => {
        setter(v);
        setPage(1);
    };
    const reset = () => {
        setAction(""); setOutcome(""); setEntityType(""); setActorUserId(""); setRequestId(""); setFrom(""); setTo(""); setPage(1);
    };

    const { data, isLoading, isError, isFetching } = useAdminAuditLogs({
        action: action.trim() || undefined,
        outcome: outcome || undefined,
        entityType: entityType.trim() || undefined,
        actorUserId: actorUserId.trim() || undefined,
        requestId: requestId.trim() || undefined,
        from: from ? dayStart(from) : undefined,
        to: to ? dayEnd(to) : undefined,
        page,
        limit: PAGE_SIZE,
    });

    const entries = data?.data ?? [];
    const total = data?.meta.total ?? 0;
    const totalPages = data?.meta.totalPages ?? Math.max(1, Math.ceil(total / PAGE_SIZE));

    return (
        <div className="space-y-6 animate-fade-in-up">
            <div>
                <h1 className="mb-1 font-archivo text-2xl font-bold text-neutral-900">Audit Log</h1>
                <p className="font-poppins text-sm text-neutral-600">A record of who did what on the platform, newest first.</p>
            </div>

            {/* Filters */}
            <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
                <label className="flex flex-col gap-1 font-poppins text-xs font-semibold text-neutral-500">
                    Action
                    <input className={`${inputCls} w-44`} placeholder="e.g. auth or admin.doctor" value={action} onChange={(e) => setFilter(setAction)(e.target.value)} />
                </label>
                <label className="flex flex-col gap-1 font-poppins text-xs font-semibold text-neutral-500">
                    Outcome
                    <select className={inputCls} value={outcome} onChange={(e) => setFilter(setOutcome)(e.target.value as "" | AuditOutcome)}>
                        <option value="">All</option>
                        <option value="success">Success</option>
                        <option value="failure">Failure</option>
                        <option value="denied">Denied</option>
                    </select>
                </label>
                <label className="flex flex-col gap-1 font-poppins text-xs font-semibold text-neutral-500">
                    Entity type
                    <input className={`${inputCls} w-36`} placeholder="e.g. doctor" value={entityType} onChange={(e) => setFilter(setEntityType)(e.target.value)} />
                </label>
                <label className="flex flex-col gap-1 font-poppins text-xs font-semibold text-neutral-500">
                    User ID
                    <input className={`${inputCls} w-28`} inputMode="numeric" value={actorUserId} onChange={(e) => setFilter(setActorUserId)(e.target.value.replace(/\D/g, ""))} />
                </label>
                <label className="flex flex-col gap-1 font-poppins text-xs font-semibold text-neutral-500">
                    Request ID
                    <input className={`${inputCls} w-52`} value={requestId} onChange={(e) => setFilter(setRequestId)(e.target.value)} />
                </label>
                <label className="flex flex-col gap-1 font-poppins text-xs font-semibold text-neutral-500">
                    From
                    <input type="date" className={inputCls} value={from} onChange={(e) => setFilter(setFrom)(e.target.value)} />
                </label>
                <label className="flex flex-col gap-1 font-poppins text-xs font-semibold text-neutral-500">
                    To
                    <input type="date" className={inputCls} value={to} onChange={(e) => setFilter(setTo)(e.target.value)} />
                </label>
                {filtersActive && (
                    <button onClick={reset} className="inline-flex h-10 items-center gap-2 rounded-lg border border-neutral-200 px-3 font-poppins text-sm font-semibold text-neutral-600 hover:bg-neutral-50">
                        <FiRotateCcw className="h-4 w-4" /> Clear
                    </button>
                )}
            </div>

            <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
                {isLoading ? (
                    <div className="divide-y divide-neutral-100">
                        {Array.from({ length: 8 }).map((_, i) => (
                            <div key={i} className="px-6 py-4"><div className="h-4 w-2/3 animate-pulse rounded bg-neutral-100" /></div>
                        ))}
                    </div>
                ) : isError ? (
                    <p className="p-12 text-center font-poppins text-sm text-neutral-500">Could not load the audit log. Please try again.</p>
                ) : entries.length === 0 ? (
                    <div className="p-12 text-center">
                        <FiList className="mx-auto mb-3 h-10 w-10 text-neutral-300" />
                        <p className="font-poppins text-sm text-neutral-400">No entries match these filters.</p>
                    </div>
                ) : (
                    <div className={`overflow-x-auto ${isFetching ? "opacity-60" : ""}`}>
                        <table className="w-full border-collapse text-left">
                            <thead>
                                <tr className="border-b border-neutral-100 bg-neutral-50">
                                    <th className={th}>When</th>
                                    <th className={th}>Actor</th>
                                    <th className={th}>Action</th>
                                    <th className={th}>Target</th>
                                    <th className={th}>Outcome</th>
                                    <th className={th}>IP</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-neutral-100">
                                {entries.map((e) => (
                                    <tr
                                        key={String(e.id)}
                                        tabIndex={0}
                                        onClick={() => setSelected(e)}
                                        onKeyDown={(ev) => ev.key === "Enter" && setSelected(e)}
                                        className="cursor-pointer transition-colors hover:bg-neutral-50 focus-visible:bg-neutral-50 focus-visible:outline-none"
                                    >
                                        <td className="whitespace-nowrap px-4 py-3 font-poppins text-sm text-neutral-700">{formatWhen(e.createdAt)}</td>
                                        <td className="whitespace-nowrap px-4 py-3 font-poppins text-sm text-neutral-900">
                                            {e.actorUserId !== null ? `User ${e.actorUserId}` : "Anonymous"}
                                            {e.actorRole && <span className="ml-1.5 text-xs text-neutral-400">{e.actorRole}</span>}
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-semibold text-neutral-800">{e.action}</td>
                                        <td className="whitespace-nowrap px-4 py-3 font-poppins text-sm text-neutral-600">
                                            {e.entityType ? `${e.entityType}${e.entityId !== null ? ` #${e.entityId}` : ""}` : "—"}
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className={`rounded-full px-2.5 py-1 font-poppins text-xs font-bold capitalize ${OUTCOME_BADGE[e.outcome] ?? "bg-neutral-100 text-neutral-600"}`}>
                                                {e.outcome}
                                            </span>
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 font-poppins text-sm text-neutral-500">{e.ip ?? "—"}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 bg-neutral-50 p-4 font-poppins text-sm text-neutral-500">
                    <p>{total} {total === 1 ? "entry" : "entries"}</p>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => setPage((p) => Math.max(1, p - 1))}
                            disabled={page <= 1}
                            className="rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-semibold hover:bg-white disabled:opacity-40"
                        >
                            Prev
                        </button>
                        <span className="text-xs">Page {page} of {totalPages}</span>
                        <button
                            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                            disabled={page >= totalPages}
                            className="rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-semibold hover:bg-white disabled:opacity-40"
                        >
                            Next
                        </button>
                    </div>
                </div>
            </div>

            {selected && <Detail entry={selected} onClose={() => setSelected(null)} />}
        </div>
    );
}

export default AdminAuditLogs;
