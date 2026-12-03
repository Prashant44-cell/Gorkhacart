"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Truck,
  ArrowLeft,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Plus,
  Edit2,
  X,
  MapPin,
  Phone,
  Mail,
  Clock,
  Car,
  User,
  Building,
  Bike,
  Footprints,
} from "lucide-react";

type Partner = {
  id: string;
  type: "individual" | "company";
  name: string;
  contactName: string;
  phone: string;
  email: string;
  emergencyPhone: string;
  address: string;
  serviceAreas: string;
  vehicleType: string;
  vehicleRegistration: string;
  licenseReference: string;
  insuranceReference: string;
  identityReference: string;
  taxReference: string;
  payoutReference: string;
  deliveryCategories: string[];
  availability: string;
  notes: string;
  status: "pending" | "active" | "suspended";
};

const deliveryCategories = [
  ["standard", "Standard Delivery"],
  ["same-day", "Same-Day Delivery"],
  ["express", "Express Delivery"],
  ["bulky", "Bulky Items"],
  ["fragile", "Fragile Items"],
  ["cold-chain", "Temperature-Controlled"],
  ["returns", "Returns & Pickups"],
];

const inputClass =
  "mt-1.5 block w-full rounded-xl border border-input-border bg-input-background px-3.5 py-2.5 text-xs font-semibold text-text-primary placeholder:text-placeholder-text focus:border-focus-ring focus:ring-2 focus:ring-focus-ring/25 focus:outline-none transition-all";

export default function DeliveryPartnersPage() {
  const [records, setRecords] = useState<Partner[]>([]);
  const [editing, setEditing] = useState<Partner | null>(null);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function load() {
    try {
      const response = await fetch("/api/admin/delivery-partners", { cache: "no-store" });
      if (!response.ok) throw new Error("Could not load delivery partners.");
      const result = await response.json();
      setRecords(result.data);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load delivery partners.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/admin/delivery-partners", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load delivery partners.");
        return response.json();
      })
      .then((result) => {
        if (active) setRecords(result.data);
      })
      .catch((cause) => {
        if (active) setError(cause instanceof Error ? cause.message : "Could not load delivery partners.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function startEdit(partner: Partner) {
    setEditing(partner);
    setSelectedCategories(partner.deliveryCategories);
    setMessage("");
    setError("");
    document.getElementById("delivery-partner-form")?.scrollIntoView({ behavior: "smooth" });
  }

  function resetForm(form?: HTMLFormElement) {
    if (form) form.reset();
    setEditing(null);
    setSelectedCategories([]);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (selectedCategories.length === 0) {
      setError("Select at least one delivery service category.");
      return;
    }
    setSaving(true);
    setError("");
    setMessage("");
    const form = event.currentTarget;
    const values = new FormData(form);
    const body = Object.fromEntries(values.entries());
    try {
      const response = await fetch("/api/admin/delivery-partners", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...body, id: editing?.id, deliveryCategories: selectedCategories }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save delivery partner.");
      setMessage(editing ? "Delivery partner updated successfully." : "Delivery partner added successfully.");
      resetForm(form);
      setLoading(true);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save delivery partner.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="container mx-auto px-4 py-6 max-w-6xl space-y-6">
      {/* Top Header Card */}
      <div className="bg-surface-primary rounded-3xl p-6 sm:p-7 border border-border-default shadow-2xs flex flex-col md:flex-row items-start md:items-center justify-between gap-5 relative overflow-hidden">
        <div className="flex items-center gap-4">
          <div className="w-13 h-13 rounded-2xl bg-surface-info-soft text-text-info flex items-center justify-center font-bold text-xl border border-border-default shrink-0 shadow-2xs">
            <Truck size={26} aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-black uppercase tracking-wider text-text-info bg-surface-info-soft px-2.5 py-0.5 rounded-full border border-border-default">
                Multi-Province Logistics
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-text-primary tracking-tight mt-1">
              Delivery Partners &amp; Couriers Directory
            </h1>
            <p className="text-xs text-text-secondary mt-0.5">
              Maintain partner profiles, service areas, vehicle compliance, and delivery rates across Nepal.
            </p>
          </div>
        </div>

        <Link
          href="/admin"
          className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-surface-secondary hover:bg-surface-elevated border border-border-default text-text-primary font-bold text-xs rounded-xl transition-colors min-h-[44px]"
        >
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Admin Dashboard</span>
        </Link>
      </div>

      {/* Action Messages */}
      {error && (
        <div role="alert" className="p-4 rounded-2xl bg-surface-danger-soft border border-border-default text-text-danger flex items-center justify-between gap-3 shadow-2xs animate-in fade-in">
          <div className="flex items-center gap-2.5">
            <AlertCircle size={18} className="text-text-danger shrink-0" aria-hidden="true" />
            <span className="text-xs font-bold">{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError("")}
            className="text-text-danger hover:underline text-xs font-bold px-2 py-1"
          >
            Dismiss
          </button>
        </div>
      )}

      {message && (
        <div role="status" className="p-4 rounded-2xl bg-surface-success-soft border border-border-default text-text-success flex items-center justify-between gap-3 shadow-2xs animate-in fade-in">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 size={18} className="text-text-success shrink-0" aria-hidden="true" />
            <span className="text-xs font-bold">{message}</span>
          </div>
          <button
            type="button"
            onClick={() => setMessage("")}
            className="text-text-success hover:underline text-xs font-bold px-2 py-1"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Delivery Partner Form */}
      <form
        key={editing?.id || "new"}
        id="delivery-partner-form"
        onSubmit={submit}
        className="rounded-3xl border border-border-default bg-surface-primary p-6 sm:p-8 shadow-2xs space-y-6"
      >
        <div className="flex items-center justify-between pb-4 border-b border-border-subtle">
          <div>
            <h2 className="text-base font-black text-text-primary">
              {editing ? `Edit Delivery Partner: ${editing.name}` : "Add New Delivery Partner"}
            </h2>
            <p className="text-xs text-text-secondary mt-0.5">
              Fields marked * are required. Keep sensitive references internal only.
            </p>
          </div>
          {editing && (
            <span className="text-xs font-bold bg-surface-info-soft text-text-info px-3 py-1 rounded-full border border-border-default">
              Editing Mode
            </span>
          )}
        </div>

        {/* Section 1: Partner & Contact */}
        <fieldset className="space-y-4">
          <legend className="text-xs font-extrabold text-text-info uppercase tracking-wider flex items-center gap-2">
            <User size={15} aria-hidden="true" />
            <span>1. Partner &amp; Contact Details</span>
          </legend>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-xs font-bold text-text-secondary">
              Partner Type *
              <select name="type" required defaultValue={editing?.type || "individual"} className={inputClass}>
                <option value="individual">Individual Courier</option>
                <option value="company">Logistics / Courier Company</option>
              </select>
            </label>

            <label className="text-xs font-bold text-text-secondary">
              Partner or Business Name *
              <input
                name="name"
                required
                maxLength={120}
                placeholder="e.g. Kathmandu Valley Express, Ramesh Thapa"
                defaultValue={editing?.name}
                className={inputClass}
              />
            </label>

            <label className="text-xs font-bold text-text-secondary">
              Primary Contact Person *
              <input
                name="contactName"
                required
                maxLength={120}
                placeholder="e.g. Ramesh Thapa"
                defaultValue={editing?.contactName}
                className={inputClass}
              />
            </label>

            <label className="text-xs font-bold text-text-secondary">
              Phone Number *
              <input
                name="phone"
                type="tel"
                required
                maxLength={30}
                placeholder="+977 98XXXXXXXX"
                defaultValue={editing?.phone}
                className={inputClass}
              />
            </label>

            <label className="text-xs font-bold text-text-secondary">
              Email Address
              <input
                name="email"
                type="email"
                maxLength={254}
                placeholder="courier@example.com"
                defaultValue={editing?.email}
                className={inputClass}
              />
            </label>

            <label className="text-xs font-bold text-text-secondary">
              Emergency Phone
              <input
                name="emergencyPhone"
                type="tel"
                maxLength={30}
                placeholder="+977 98XXXXXXXX"
                defaultValue={editing?.emergencyPhone}
                className={inputClass}
              />
            </label>

            <label className="text-xs font-bold text-text-secondary sm:col-span-2">
              Office or Dispatch Address *
              <input
                name="address"
                required
                maxLength={300}
                placeholder="e.g. Putalisadak, Ward 28, Kathmandu"
                defaultValue={editing?.address}
                className={inputClass}
              />
            </label>
          </div>
        </fieldset>

        {/* Section 2: Coverage & Delivery Services */}
        <fieldset className="space-y-4 pt-4 border-t border-border-subtle">
          <legend className="text-xs font-extrabold text-text-info uppercase tracking-wider flex items-center gap-2">
            <MapPin size={15} aria-hidden="true" />
            <span>2. Coverage &amp; Delivery Services</span>
          </legend>

          <label className="block text-xs font-bold text-text-secondary">
            Service Areas (Districts, Cities, or Routes) *
            <textarea
              name="serviceAreas"
              required
              maxLength={500}
              rows={2}
              placeholder="e.g. Kathmandu Valley (Kathmandu, Lalitpur, Bhaktapur), Pokhara, Chitwan"
              defaultValue={editing?.serviceAreas}
              className={inputClass}
            />
          </label>

          <div>
            <span className="block text-xs font-bold text-text-secondary mb-2">
              Delivery Capabilities &amp; Categories *
            </span>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {deliveryCategories.map(([value, label]) => {
                const checked = selectedCategories.includes(value);
                return (
                  <label
                    key={value}
                    className={`flex items-center gap-2.5 rounded-xl border p-3 text-xs font-semibold cursor-pointer transition-all ${
                      checked
                        ? "bg-surface-info-soft border-accent-info text-text-info"
                        : "bg-surface-secondary border-border-default text-text-primary hover:bg-surface-elevated"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(event) =>
                        setSelectedCategories((current) =>
                          event.target.checked
                            ? [...current, value]
                            : current.filter((item) => item !== value)
                        )
                      }
                      className="w-4 h-4 text-text-info rounded focus:ring-focus-ring cursor-pointer"
                    />
                    <span>{label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <label className="block text-xs font-bold text-text-secondary">
            Operating Hours &amp; Working Days
            <input
              name="availability"
              maxLength={200}
              placeholder="e.g. Sun–Fri, 8 AM–7 PM (Nepali Standard Time)"
              defaultValue={editing?.availability}
              className={inputClass}
            />
          </label>
        </fieldset>

        {/* Section 3: Vehicle & Compliance References */}
        <fieldset className="space-y-4 pt-4 border-t border-border-subtle">
          <legend className="text-xs font-extrabold text-text-info uppercase tracking-wider flex items-center gap-2">
            <Car size={15} aria-hidden="true" />
            <span>3. Vehicle &amp; Compliance References</span>
          </legend>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-xs font-bold text-text-secondary">
              Primary Transport Type *
              <select
                name="vehicleType"
                required
                defaultValue={editing?.vehicleType || "motorcycle"}
                className={inputClass}
              >
                {["bicycle", "motorcycle", "car", "van", "truck", "on-foot", "other"].map((value) => (
                  <option key={value} value={value}>
                    {value.replace("-", " ").toUpperCase()}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-xs font-bold text-text-secondary">
              Vehicle Registration Reference
              <input
                name="vehicleRegistration"
                maxLength={80}
                placeholder="e.g. Ba 2 Pa 5432"
                defaultValue={editing?.vehicleRegistration}
                className={inputClass}
              />
            </label>

            <label className="text-xs font-bold text-text-secondary">
              Driver License Reference
              <input
                name="licenseReference"
                maxLength={100}
                placeholder="Internal verification ID"
                defaultValue={editing?.licenseReference}
                className={inputClass}
              />
            </label>

            <label className="text-xs font-bold text-text-secondary">
              Insurance Reference
              <input
                name="insuranceReference"
                maxLength={100}
                placeholder="Policy or insurance certificate #"
                defaultValue={editing?.insuranceReference}
                className={inputClass}
              />
            </label>

            <label className="text-xs font-bold text-text-secondary">
              Identity Verification Reference
              <input
                name="identityReference"
                maxLength={100}
                placeholder="Citizenship / National ID ref"
                defaultValue={editing?.identityReference}
                className={inputClass}
              />
            </label>

            <label className="text-xs font-bold text-text-secondary">
              PAN / Tax Registration Reference
              <input
                name="taxReference"
                maxLength={100}
                placeholder="Nepal PAN / Company registration #"
                defaultValue={editing?.taxReference}
                className={inputClass}
              />
            </label>
          </div>
        </fieldset>

        {/* Section 4: Payment & Operating Status */}
        <fieldset className="space-y-4 pt-4 border-t border-border-subtle">
          <legend className="text-xs font-extrabold text-text-info uppercase tracking-wider flex items-center gap-2">
            <ShieldCheck size={15} aria-hidden="true" />
            <span>4. Payment &amp; Operational Status</span>
          </legend>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-xs font-bold text-text-secondary">
              Payout Method Reference
              <input
                name="payoutReference"
                maxLength={100}
                placeholder="Bank / eSewa internal ref (no full cards)"
                defaultValue={editing?.payoutReference}
                className={inputClass}
              />
            </label>

            <label className="text-xs font-bold text-text-secondary">
              Partner Status *
              <select
                name="status"
                required
                defaultValue={editing?.status || "pending"}
                className={inputClass}
              >
                <option value="pending">Pending Review</option>
                <option value="active">Active &amp; Dispatched</option>
                <option value="suspended">Suspended</option>
              </select>
            </label>

            <label className="text-xs font-bold text-text-secondary sm:col-span-2">
              Internal Administrative Notes
              <textarea
                name="notes"
                maxLength={1000}
                rows={2}
                placeholder="Confidential notes on reliability, peak hour capacity, or route coverage..."
                defaultValue={editing?.notes}
                className={inputClass}
              />
            </label>
          </div>
        </fieldset>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-3 pt-3">
          <button
            type="submit"
            disabled={saving}
            className="btn-primary-orange rounded-xl px-6 py-3 font-black text-xs shadow-xs disabled:opacity-50 min-h-[44px] flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-focus-ring"
          >
            {saving ? (
              <span>Saving Partner...</span>
            ) : editing ? (
              <>
                <Edit2 size={15} aria-hidden="true" />
                <span>Save Changes</span>
              </>
            ) : (
              <>
                <Plus size={16} aria-hidden="true" />
                <span>Add Delivery Partner</span>
              </>
            )}
          </button>

          {editing && (
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setSelectedCategories([]);
              }}
              className="rounded-xl border border-border-default bg-surface-secondary hover:bg-surface-elevated px-5 py-3 text-xs font-bold text-text-primary transition-colors min-h-[44px] flex items-center gap-1.5"
            >
              <X size={15} aria-hidden="true" />
              <span>Cancel Editing</span>
            </button>
          )}
        </div>
      </form>

      {/* Partner Directory List */}
      <section className="rounded-3xl border border-border-default bg-surface-primary p-6 sm:p-8 shadow-2xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
          <div>
            <h2 className="text-base font-black text-text-primary">
              Partner Directory ({records.length})
            </h2>
            <p className="text-xs text-text-secondary">
              Registered couriers and logistics partners available for order fulfillment.
            </p>
          </div>
        </div>

        {loading ? (
          <p className="text-xs text-text-secondary italic py-6 text-center">Loading delivery partners...</p>
        ) : records.length === 0 ? (
          <div className="py-12 text-center text-text-muted space-y-2">
            <Truck size={32} className="mx-auto text-text-muted stroke-1" aria-hidden="true" />
            <p className="font-semibold text-text-primary">No delivery partners registered yet.</p>
            <p className="text-xs text-text-secondary">Use the form above to add your first courier or delivery company.</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {records.map((partner) => (
              <article
                key={partner.id}
                className="rounded-2xl border border-border-default hover:border-accent-info transition-all p-5 bg-surface-primary shadow-2xs space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="p-2 rounded-xl bg-surface-info-soft text-text-info border border-border-default">
                      {partner.type === "company" ? <Building size={16} aria-hidden="true" /> : <User size={16} aria-hidden="true" />}
                    </span>
                    <div>
                      <h3 className="font-black text-sm text-text-primary">{partner.name}</h3>
                      <p className="text-[11px] text-text-secondary capitalize">{partner.type} courier</p>
                    </div>
                  </div>

                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wide border border-border-default ${
                      partner.status === "active"
                        ? "bg-surface-success-soft text-text-success"
                        : partner.status === "suspended"
                        ? "bg-surface-danger-soft text-text-danger"
                        : "bg-surface-warning-soft text-text-warning"
                    }`}
                  >
                    {partner.status}
                  </span>
                </div>

                <div className="space-y-1.5 text-xs text-text-secondary pt-1">
                  <p className="flex items-center gap-2">
                    <User size={13} className="text-text-muted shrink-0" aria-hidden="true" />
                    <span>Contact: <strong className="text-text-primary">{partner.contactName}</strong></span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Phone size={13} className="text-text-muted shrink-0" aria-hidden="true" />
                    <a href={`tel:${partner.phone}`} className="text-text-info font-semibold hover:underline">
                      {partner.phone}
                    </a>
                  </p>
                  <p className="flex items-center gap-2">
                    <MapPin size={13} className="text-text-muted shrink-0" aria-hidden="true" />
                    <span className="truncate">{partner.serviceAreas}</span>
                  </p>
                  {partner.availability && (
                    <p className="flex items-center gap-2 text-[11px] text-text-muted">
                      <Clock size={13} className="text-text-muted shrink-0" aria-hidden="true" />
                      <span>{partner.availability}</span>
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {partner.deliveryCategories?.map((cat) => (
                    <span
                      key={cat}
                      className="text-[11px] font-semibold bg-surface-info-soft text-text-info px-2 py-0.5 rounded-md border border-border-default"
                    >
                      {cat}
                    </span>
                  ))}
                </div>

                <div className="pt-2 border-t border-border-subtle flex items-center justify-between">
                  <span className="text-[11px] font-mono text-text-muted uppercase">
                    Transport: {partner.vehicleType}
                  </span>
                  <button
                    type="button"
                    onClick={() => startEdit(partner)}
                    className="text-xs font-bold text-text-info flex items-center gap-1 hover:underline min-h-[32px]"
                  >
                    <Edit2 size={12} aria-hidden="true" />
                    <span>Edit Partner</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
