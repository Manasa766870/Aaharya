import { useCallback, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ShieldCheck } from 'lucide-react'
import { donationService } from '../../services/donationService'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { apiError, FOOD_CATEGORIES, FOOD_UNITS, toIsoOrNull } from '../../utils/format'
import DonationLocationPicker from '../../components/maps/DonationLocationPicker'

export default function AddDonation() {
  const { auth } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [saving, setSaving] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})
  const [form, setForm] = useState({
    title: '',
    category: 'Cooked Meals',
    description: '',
    quantity: '',
    estimatedServings: '',
    unit: 'kg',
    pickupAddress: '',
    pickupLatitude: '',
    pickupLongitude: '',
    city: auth?.city || '',
    preparedAt: '',
    expiresAt: '',
    collectionDeadline: '',
    pickupWindowStart: '',
    pickupWindowEnd: '',
    storageConditions: 'Room temperature (covered & sealed)',
    allergens: '',
    dietaryInformation: '',
    additionalInstructions: '',
    imageUrl: '',
    safetyDeclared: false,
  })

  const set = (k, v) => setForm((prev) => ({ ...prev, [k]: v }))
  const setPickupLocation = useCallback((location) => {
    setForm((prev) => ({
      ...prev,
      pickupAddress: location.address,
      pickupLatitude: location.latitude,
      pickupLongitude: location.longitude,
    }))
  }, [])

  const submit = async (e) => {
    e.preventDefault()
    if (saving) return

    const errors = {}
    if (!form.title.trim()) errors.title = 'Food title is required'
    if (!form.quantity || Number(form.quantity) <= 0) errors.quantity = 'Quantity must be greater than zero'
    if (!form.pickupAddress.trim()) errors.pickupAddress = 'Pickup address is required'
    if ((form.pickupLatitude === '') !== (form.pickupLongitude === '')) {
      errors.pickupAddress = 'Enter both pickup coordinates, or select a location on the map'
    }
    if (form.pickupLatitude !== '' &&
        (Number(form.pickupLatitude) < -90 || Number(form.pickupLatitude) > 90 ||
         Number(form.pickupLongitude) < -180 || Number(form.pickupLongitude) > 180)) {
      errors.pickupAddress = 'Pickup coordinates are outside the valid range'
    }
    if (!form.collectionDeadline) errors.collectionDeadline = 'Collection deadline is required'

    const now = Date.now()
    if (form.collectionDeadline && new Date(form.collectionDeadline).getTime() <= now) {
      errors.collectionDeadline = 'Collection deadline must be in the future'
    }
    if (form.preparedAt && form.expiresAt &&
        new Date(form.preparedAt).getTime() >= new Date(form.expiresAt).getTime()) {
      errors.expiresAt = 'Safe consumption deadline must be after preparation time'
    }
    if (form.pickupWindowStart && form.pickupWindowEnd &&
        new Date(form.pickupWindowStart).getTime() >= new Date(form.pickupWindowEnd).getTime()) {
      errors.pickupWindowEnd = 'Pickup window end must be after its start'
    }
    if (!form.safetyDeclared) errors.safetyDeclared = 'Please confirm the food safety declaration before publishing'

    setFieldErrors(errors)
    if (Object.keys(errors).length) {
      toast.error('Please correct the highlighted fields')
      return
    }
    setSaving(true)
    try {
      await donationService.create({
        title: form.title,
        category: form.category,
        description: form.description,
        quantity: Number(form.quantity),
        estimatedServings: form.estimatedServings ? Number(form.estimatedServings) : null,
        unit: form.unit,
        pickupAddress: form.pickupAddress,
        pickupLatitude: form.pickupLatitude === '' ? null : Number(form.pickupLatitude),
        pickupLongitude: form.pickupLongitude === '' ? null : Number(form.pickupLongitude),
        city: form.city,
        preparedAt: toIsoOrNull(form.preparedAt),
        expiresAt: toIsoOrNull(form.expiresAt),
        collectionDeadline: toIsoOrNull(form.collectionDeadline),
        pickupWindowStart: toIsoOrNull(form.pickupWindowStart),
        pickupWindowEnd: toIsoOrNull(form.pickupWindowEnd),
        storageConditions: form.storageConditions,
        allergens: form.allergens,
        dietaryInformation: form.dietaryInformation,
        additionalInstructions: form.additionalInstructions,
        imageUrl: form.imageUrl,
        safetyDeclared: form.safetyDeclared,
      })
      toast.success('Donation published successfully!')
      navigate('/dashboard/donor/donations')
    } catch (err) {
      const responseErrors = err?.response?.data?.errors
      if (responseErrors) setFieldErrors(responseErrors)
      toast.error(apiError(err, 'Failed to publish donation'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#234B36]">Create Food Donation</h1>
        <p className="text-sm text-[#788078]">Include accurate food safety and pickup details so recipient organizations can act quickly.</p>
      </div>

      <form onSubmit={submit} className="card p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold mb-1">Food title *</label>
            <input required className="input-field" placeholder="e.g. Fresh Vegetable Pulao & Dal (Event Surplus)" value={form.title} onChange={(e) => set('title', e.target.value)} />
            {fieldErrors.title && <p className="mt-1 text-xs text-red-600">{fieldErrors.title}</p>}
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Category *</label>
            <select className="input-field" value={form.category} onChange={(e) => set('category', e.target.value)}>
              {FOOD_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-semibold mb-1">Quantity *</label>
              <input type="number" step="0.01" min="0.01" required className="input-field" value={form.quantity} onChange={(e) => set('quantity', e.target.value)} />
              {fieldErrors.quantity && <p className="mt-1 text-xs text-red-600">{fieldErrors.quantity}</p>}
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Estimated servings</label>
              <input
                type="number"
                min="0"
                step="1"
                className="input-field"
                value={form.estimatedServings}
                onChange={(e) => set('estimatedServings', e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Unit *</label>
              <select className="input-field" value={form.unit} onChange={(e) => set('unit', e.target.value)}>
                {FOOD_UNITS.map((u) => <option key={u}>{u}</option>)}
              </select>
            </div>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold mb-1">Description</label>
            <textarea rows={3} className="input-field" placeholder="Describe packaging, meal contents, and handling notes…" value={form.description} onChange={(e) => set('description', e.target.value)} />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Preparation date & time</label>
            <input type="datetime-local" className="input-field" value={form.preparedAt} onChange={(e) => set('preparedAt', e.target.value)} />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Safe consumption deadline</label>
            <input type="datetime-local" className="input-field" value={form.expiresAt} onChange={(e) => set('expiresAt', e.target.value)} />
            {fieldErrors.expiresAt && <p className="mt-1 text-xs text-red-600">{fieldErrors.expiresAt}</p>}
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Collection deadline *</label>
            <input type="datetime-local" required className="input-field" value={form.collectionDeadline} onChange={(e) => set('collectionDeadline', e.target.value)} />
            {fieldErrors.collectionDeadline && <p className="mt-1 text-xs text-red-600">{fieldErrors.collectionDeadline}</p>}
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Pickup window start</label>
            <input type="datetime-local" className="input-field" value={form.pickupWindowStart} onChange={(e) => set('pickupWindowStart', e.target.value)} />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Pickup window end</label>
            <input type="datetime-local" className="input-field" value={form.pickupWindowEnd} onChange={(e) => set('pickupWindowEnd', e.target.value)} />
            {fieldErrors.pickupWindowEnd && <p className="mt-1 text-xs text-red-600">{fieldErrors.pickupWindowEnd}</p>}
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Storage conditions</label>
            <input className="input-field" value={form.storageConditions} onChange={(e) => set('storageConditions', e.target.value)} />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Allergens (if any)</label>
            <input className="input-field" placeholder="e.g. Dairy, Nuts, Gluten" value={form.allergens} onChange={(e) => set('allergens', e.target.value)} />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Dietary information</label>
            <input className="input-field" placeholder="e.g. Vegetarian, contains dairy" value={form.dietaryInformation} onChange={(e) => set('dietaryInformation', e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold mb-1">Pickup instructions</label>
            <textarea rows={2} maxLength={500} className="input-field" value={form.additionalInstructions} onChange={(e) => set('additionalInstructions', e.target.value)} />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Image URL (optional)</label>
            <input type="url" className="input-field" placeholder="https://…" value={form.imageUrl} onChange={(e) => set('imageUrl', e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <DonationLocationPicker
              address={form.pickupAddress}
              latitude={form.pickupLatitude}
              longitude={form.pickupLongitude}
              onChange={setPickupLocation}
              required
            />
            {fieldErrors.pickupAddress && <p className="mt-1 text-xs text-red-600">{fieldErrors.pickupAddress}</p>}
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">City</label>
            <input className="input-field" value={form.city} onChange={(e) => set('city', e.target.value)} />
          </div>
        </div>

        <label className="flex items-start gap-3 rounded-xl bg-[#EFEBDD] border border-[#d8d3c1] p-4 cursor-pointer">
          <input
            type="checkbox"
            checked={form.safetyDeclared}
            onChange={(e) => set('safetyDeclared', e.target.checked)}
            className="mt-1 h-4 w-4 accent-[#234B36]"
          />
          <span className="text-xs text-[#29332C] leading-relaxed">
            <ShieldCheck size={14} className="inline mr-1 text-[#234B36]" />
            <strong>Food Safety Declaration:</strong> I confirm this food has been stored safely, has not passed its safe consumption deadline, and that accurate allergen and preparation details have been provided.
          </span>
        </label>
        {fieldErrors.safetyDeclared && <p className="-mt-3 text-xs text-red-600">{fieldErrors.safetyDeclared}</p>}

        <div className="flex justify-end gap-3">
          <button type="button" onClick={() => navigate(-1)} className="btn-secondary">Cancel</button>
          <button type="submit" disabled={saving} className="btn-primary px-6">
            {saving ? 'Publishing…' : 'Publish Donation'}
          </button>
        </div>
      </form>
    </div>
  )
}
