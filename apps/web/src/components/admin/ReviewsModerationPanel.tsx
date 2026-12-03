"use client";

import React, { useEffect, useState } from "react";
import type { ProductReview, ProductReviewStatus } from "@gorkhakart/shared";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";

export function ReviewsModerationPanel() {
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [responseDrafts, setResponseDrafts] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/admin/reviews?status=${encodeURIComponent(statusFilter)}`)
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (cancelled) return;
        if (!ok || !json.success) {
          setError(json.error || "Failed to load reviews.");
          return;
        }
        setError(null);
        setReviews(json.data.reviews || []);
      })
      .catch(() => {
        if (!cancelled) setError("Network error loading reviews.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [statusFilter, reloadTick]);

  const handleModerate = async (
    reviewId: string,
    nextStatus: ProductReviewStatus,
    adminResponse?: string
  ) => {
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch(`/api/admin/reviews/${encodeURIComponent(reviewId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus, adminResponse }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error || "Moderation update failed.");
        return;
      }
      setSuccess(`Review ${reviewId} set to ${nextStatus}.`);
      setReloadTick((t) => t + 1);
    } catch {
      setError("Network error updating review.");
    }
  };

  return (
    <div className="bg-surface-primary rounded-2xl border border-border-default p-5 space-y-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-base font-extrabold text-text-primary">
          Customer Review Moderation &amp; Store Responses
        </h3>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-1.5 rounded-lg border border-border-default bg-surface-secondary text-text-primary"
        >
          <option value="ALL">All Reviews</option>
          <option value="PENDING">Pending / Escalated</option>
          <option value="APPROVED">Approved</option>
          <option value="HIDDEN">Hidden</option>
          <option value="REJECTED">Rejected</option>
        </select>
      </div>

      {error && (
        <div role="alert" className="p-2.5 rounded-lg bg-surface-danger-soft text-text-danger flex items-center gap-2">
          <AlertCircle size={14} /> {error}
        </div>
      )}
      {success && (
        <div role="status" className="p-2.5 rounded-lg bg-surface-success-soft text-text-success flex items-center gap-2">
          <CheckCircle2 size={14} /> {success}
        </div>
      )}

      {loading ? (
        <div className="flex items-center gap-2 text-text-secondary">
          <Loader2 size={14} className="animate-spin" /> Loading customer reviews...
        </div>
      ) : reviews.length === 0 ? (
        <p className="text-text-secondary">No customer reviews matching filter.</p>
      ) : (
        <div className="space-y-3">
          {reviews.map((rev) => (
            <div
              key={rev.id}
              className="p-4 rounded-xl bg-surface-secondary border border-border-default space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-text-primary">{rev.authorName}</span>
                  <span className="px-2 py-0.5 rounded-full bg-surface-primary border border-border-default font-mono text-[10px]">
                    {rev.status || "APPROVED"}
                  </span>
                  {(rev.reportCount || 0) > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-surface-danger-soft text-text-danger font-bold text-[10px]">
                      Reports: {rev.reportCount}
                    </span>
                  )}
                </div>
                <span className="text-text-muted">Product {rev.productId}</span>
              </div>
              <p className="font-bold text-text-primary">
                {"★".repeat(Math.round(rev.rating))} — {rev.title}
              </p>
              <p className="text-text-secondary">{rev.body || rev.comment}</p>

              <div className="flex flex-col sm:flex-row gap-2 pt-1">
                <input
                  type="text"
                  placeholder="Write official store response..."
                  value={responseDrafts[rev.id] ?? rev.adminResponse ?? ""}
                  onChange={(e) =>
                    setResponseDrafts((prev) => ({ ...prev, [rev.id]: e.target.value }))
                  }
                  className="flex-1 px-3 py-1.5 rounded-lg border border-border-default bg-surface-primary text-text-primary"
                />
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      void handleModerate(
                        rev.id,
                        "APPROVED",
                        responseDrafts[rev.id] ?? rev.adminResponse
                      )
                    }
                    className="px-3 py-1.5 rounded-lg bg-surface-success-soft text-text-success border border-border-default font-bold"
                  >
                    Approve &amp; Reply
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void handleModerate(
                        rev.id,
                        "HIDDEN",
                        responseDrafts[rev.id] ?? rev.adminResponse
                      )
                    }
                    className="px-3 py-1.5 rounded-lg bg-surface-warning-soft text-text-warning border border-border-default font-bold"
                  >
                    Hide
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void handleModerate(
                        rev.id,
                        "REJECTED",
                        responseDrafts[rev.id] ?? rev.adminResponse
                      )
                    }
                    className="px-3 py-1.5 rounded-lg bg-surface-danger-soft text-text-danger border border-border-default font-bold"
                  >
                    Reject
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
