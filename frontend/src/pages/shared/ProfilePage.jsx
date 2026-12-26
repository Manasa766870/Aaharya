import { useEffect, useState } from 'react'
import Loader from '../../components/common/Loader'
import { userService } from '../../services/userService'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { apiError } from '../../utils/format'
import DonationLocationPicker from '../../components/maps/DonationLocationPicker'

export default function ProfilePage() {
  const { auth, login } = useAuth()
  const toast = useToast()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    name: '', organizationName: '', organizationType: '', registrationNumber: '',
    capacityMeals: '', dietaryPreferences: '', phone: '', city: '', address: '',
    latitude: '', longitude: '',
    serviceArea: '', vehicleType: '', availabilityStatus: 'AVAILABLE',
    maxDeliveryDistanceKm: '', maxCarryingCapacityKg: '', emergencyContact: '',
    availableDays: '', availableTimes: '', profilePhotoUrl: '',
  })

  useEffect(() => {
    userService.getProfile()
      .then((res) => {
        const u = res.user || {}
        const dp = res.donorProfile || {}
        const rp = res.recipientProfile || {}
        const vp = res.volunteerProfile || {}
        setForm({
          name: u.name || '',
          organizationName: u.organizationName || dp.businessName || rp.organizationName || '',
          organizationType: dp.businessType || rp.organizationType || '',
          registrationNumber: dp.fssaiNumber || rp.registrationNumber || '',
          capacityMeals: rp.capacityMeals || '',
          dietaryPreferences: rp.dietaryPreferences || '',
          phone: u.phone || dp.phone || rp.phone || vp.phone || '',
          city: u.city || dp.city || rp.city || vp.city || '',
          address: u.address || dp.address || rp.address || '',
          latitude: u.latitude ?? '',
          longitude: u.longitude ?? '',
          serviceArea: vp.serviceArea || '',
          vehicleType: vp.vehicleType || '',
          availabilityStatus: vp.availabilityStatus || 'AVAILABLE',
          maxDeliveryDistanceKm: vp.maxDeliveryDistanceKm ?? '',
          maxCarryingCapacityKg: vp.maxCarryingCapacityKg ?? '',
          emergencyContact: vp.emergencyContact || '',
          availableDays: vp.availableDays || '',
          availableTimes: vp.availableTimes || '',
          profilePhotoUrl: vp.profilePhotoUrl || '',
        })
      })
      .finally(() => setLoading(false))
  }, [])

  const submit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const updated = await userService.updateProfile({
        ...form,
        capacityMeals: form.capacityMeals ? Number(form.capacityMeals) : null,
        maxDeliveryDistanceKm: form.maxDeliveryDistanceKm === '' ? null : Number(form.maxDeliveryDistanceKm),
        maxCarryingCapacityKg: form.maxCarryingCapacityKg === '' ? null : Number(form.maxCarryingCapacityKg),
        latitude: form.latitude === '' ? null : Number(form.latitude),
        longitude: form.longitude === '' ? null : Number(form.longitude),
      })
      if (auth) {
        login({ ...auth, name: updated.name, organizationName: updated.organizationName, city: updated.city })
      }
      toast.success('Profile updated')
    } catch (err) {
      toast.error(apiError(err, 'Failed to update profile'))
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <Loader />

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#234B36]">Profile Settings</h1>
        <p className="text-sm text-[#788078]">Keep your contact and location details up to date for smooth pickups.</p>
      </div>
      <form onSubmit={submit} className="card p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Full name</label>
            <input required className="input-field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Phone</label>
            <input className="input-field" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">City</label>
            <input className="input-field" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
          </div>
          {!['RECIPIENT', 'VOLUNTEER'].includes(auth?.role) && (
            <div>
              <label className="block text-xs font-semibold mb-1">Address</label>
              <input className="input-field" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            </div>
          )}
          {['RECIPIENT', 'VOLUNTEER'].includes(auth?.role) && (
            <div className="sm:col-span-2">
              <DonationLocationPicker
                address={form.address}
                latitude={form.latitude}
                longitude={form.longitude}
                onChange={(location) => setForm((previous) => ({
                  ...previous,
                  address: location.address,
                  latitude: location.latitude,
                  longitude: location.longitude,
                }))}
              />
            </div>
          )}

          {auth?.role !== 'VOLUNTEER' && (
            <>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  {auth?.role === 'DONOR' ? 'Business name' : 'Organization name'}
                </label>
                <input className="input-field" value={form.organizationName} onChange={(e) => setForm({ ...form, organizationName: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Type</label>
                <input className="input-field" value={form.organizationType} onChange={(e) => setForm({ ...form, organizationType: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  {auth?.role === 'DONOR' ? 'FSSAI / License no.' : 'Registration number'}
                </label>
                <input className="input-field" value={form.registrationNumber} onChange={(e) => setForm({ ...form, registrationNumber: e.target.value })} />
              </div>
            </>
          )}

          {auth?.role === 'RECIPIENT' && (
            <>
              <div>
                <label className="block text-xs font-semibold mb-1">Daily meal capacity</label>
                <input type="number" className="input-field" value={form.capacityMeals} onChange={(e) => setForm({ ...form, capacityMeals: e.target.value })} />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Dietary preferences / accepted categories</label>
                <input className="input-field" placeholder="e.g. Vegetarian, Cooked Meals, Dry Grains" value={form.dietaryPreferences} onChange={(e) => setForm({ ...form, dietaryPreferences: e.target.value })} />
              </div>
            </>
          )}

          {auth?.role === 'VOLUNTEER' && (
            <>
              <div>
                <label className="block text-xs font-semibold mb-1">Service area</label>
                <input className="input-field" value={form.serviceArea} onChange={(e) => setForm({ ...form, serviceArea: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Vehicle type</label>
                <input className="input-field" value={form.vehicleType} onChange={(e) => setForm({ ...form, vehicleType: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Availability</label>
                <select className="input-field" value={form.availabilityStatus} onChange={(e) => setForm({ ...form, availabilityStatus: e.target.value })}>
                  <option value="AVAILABLE">Available</option>
                  <option value="BUSY">Busy</option>
                  <option value="OFFLINE">Offline</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Maximum delivery distance (km)</label>
                <input type="number" min="0" step="0.1" className="input-field" value={form.maxDeliveryDistanceKm} onChange={(e) => setForm({ ...form, maxDeliveryDistanceKm: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Maximum carrying capacity (kg)</label>
                <input type="number" min="0" step="0.1" className="input-field" value={form.maxCarryingCapacityKg} onChange={(e) => setForm({ ...form, maxCarryingCapacityKg: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Emergency contact</label>
                <input className="input-field" value={form.emergencyContact} onChange={(e) => setForm({ ...form, emergencyContact: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Available days</label>
                <input className="input-field" placeholder="Mon, Tue, Wed" value={form.availableDays} onChange={(e) => setForm({ ...form, availableDays: e.target.value })} />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Available timings</label>
                <input className="input-field" placeholder="18:00-21:00" value={form.availableTimes} onChange={(e) => setForm({ ...form, availableTimes: e.target.value })} />
              </div>
            </>
          )}
        </div>
        <button type="submit" disabled={saving} className="btn-primary">
          {saving ? 'Saving…' : 'Save Changes'}
        </button>
      </form>
    </div>
  )
}
