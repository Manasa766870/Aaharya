import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight, ShieldCheck, Truck, Users, Clock, MapPin,
  HeartHandshake, UtensilsCrossed, CheckCircle2, Leaf,
  Navigation, KeyRound, Route, ClipboardCheck,
} from 'lucide-react'
import Navbar from '../../components/common/Navbar'
import Footer from '../../components/common/Footer'
import Seo from '../../components/common/Seo'
import StatusBadge from '../../components/common/StatusBadge'
import AnimatedNumber from '../../components/common/AnimatedNumber'
import { userService } from '../../services/userService'
import { donationService } from '../../services/donationService'
import { formatDateTime } from '../../utils/format'

const JOURNEY_STEPS = [
  {
    id: 'posted',
    step: '01',
    icon: UtensilsCrossed,
    title: 'Surplus Listed',
    actor: 'Donor',
    badge: 'POSTED',
    summary: 'Restaurants, caterers, bakeries, or supermarkets list surplus food with quantity, allergens, storage conditions, and collection deadline.',
    safeguard: 'Requires food safety declaration before listing goes live.',
  },
  {
    id: 'requested',
    step: '02',
    icon: Users,
    title: 'Matched & Approved',
    actor: 'Recipient NGO',
    badge: 'ACCEPTED',
    summary: 'Verified NGOs, shelters, and community kitchens request exact quantities needed. Donor approval atomically reserves the food with zero overbooking.',
    safeguard: 'Pessimistic database locking prevents duplicate or excess claims.',
  },
  {
    id: 'transit',
    step: '03',
    icon: Truck,
    title: 'Volunteer Transport',
    actor: 'Volunteer',
    badge: 'PICKED_UP',
    summary: 'When transport is needed, a volunteer independently inspects the route and accepts the task, sharing optional live GPS en route to the recipient.',
    safeguard: 'Expiring 6-digit Pickup and Delivery OTPs verify every handoff.',
  },
  {
    id: 'completed',
    step: '04',
    icon: ClipboardCheck,
    title: 'Inspected & Logged',
    actor: 'Recipient NGO',
    badge: 'COMPLETED',
    summary: 'The recipient inspects the food upon arrival and confirms receipt. Every status change is permanently recorded in the audit history and impact totals.',
    safeguard: 'Live tracking stops automatically once delivery is confirmed.',
  },
]

export default function Home() {
  const [impact, setImpact] = useState(null)
  const [featured, setFeatured] = useState([])
  const [activeStepIdx, setActiveStepIdx] = useState(0)

  useEffect(() => {
    userService.publicImpact().then(setImpact).catch(() => setImpact(null))
    donationService.explore()
      .then((data) => setFeatured(Array.isArray(data) ? data.slice(0, 3) : []))
      .catch(() => setFeatured([]))
  }, [])

  const currentStep = JOURNEY_STEPS[activeStepIdx]

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F6EF]">
      <Seo
        title="AAHARYA | Food Donation and Redistribution Platform"
        description="Connect surplus food with verified NGOs and volunteers through AAHARYA's transparent food rescue platform."
        path="/"
      />
      <Navbar />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-[#e4e1d5] bg-[#F8F6EF]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-6 reveal-up">
              <span className="inline-flex items-center gap-2 rounded-full bg-[#EFEBDD] border border-[#d8d3c1] px-3.5 py-1.5 text-xs font-semibold tracking-wider uppercase text-[#234B36]">
                <Leaf size={14} className="text-[#4F7957]" /> Nourishing Lives. Reducing Food Waste.
              </span>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-tight leading-[1.07] text-[#234B36]">
                Every surplus meal deserves a <span className="text-[#C97952]">second journey.</span>
              </h1>

              <p className="text-base sm:text-lg text-[#5c655d] leading-relaxed max-w-xl">
                AAHARYA connects restaurants, hotels, caterers, and supermarkets with verified recipient organizations and community volunteers—making every rescue safe, verifiable, and trackable from kitchen to community.
              </p>

              <div className="flex flex-wrap gap-3 pt-1">
                <Link to="/register?role=DONOR" className="btn-primary px-6 py-3 text-sm sm:text-base">
                  Donate Food <ArrowRight size={17} />
                </Link>
                <Link to="/explore" className="btn-secondary px-5 py-3 text-sm sm:text-base">
                  Find Food
                </Link>
                <Link
                  to="/register?role=VOLUNTEER"
                  className="inline-flex items-center justify-center gap-2 rounded-[0.625rem] border border-[#4F7957]/40 bg-white px-5 py-3 font-display text-sm sm:text-base font-semibold text-[#234B36] transition-colors hover:bg-[#e7f1e8]"
                >
                  <Truck size={17} className="text-[#4F7957]" /> Become a Volunteer
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs sm:text-sm text-[#5c655d]">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck size={16} className="text-[#4F7957]" /> Verified partners
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <KeyRound size={16} className="text-[#4F7957]" /> OTP pickup & delivery
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <HeartHandshake size={16} className="text-[#4F7957]" /> Full audit trail
                </span>
              </div>
            </div>

            <div className="lg:col-span-6 relative reveal-up reveal-delay-1">
              <div className="overflow-hidden rounded-2xl border border-[#e4e1d5] shadow-md bg-[#EFEBDD]">
                <img
                  src="https://images.unsplash.com/photo-1593113598332-cd288d649433?auto=format&fit=crop&w=1200&q=85"
                  alt="Volunteers preparing fresh food parcels for community redistribution"
                  className="w-full h-[340px] sm:h-[430px] object-cover"
                />
              </div>

              <div className="mt-4 sm:mt-0 sm:absolute sm:-bottom-5 sm:-left-5 rounded-xl bg-white border border-[#e4e1d5] px-5 py-3.5 shadow-md flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-[#e7f1e8] text-[#234B36] flex items-center justify-center shrink-0">
                  <CheckCircle2 size={20} />
                </div>
                <div>
                  <p className="text-[11px] font-medium text-[#788078]">Safety-first logistics</p>
                  <p className="text-sm font-bold text-[#234B36]">Trackable OTP handoffs & inspection</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Live Impact Strip (strictly database-backed) */}
        <section className="bg-[#234B36] text-white py-12 sm:py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#A9BFA5]">Live Platform Metrics</p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
                  Transparent, database-backed impact
                </h2>
              </div>
              <Link to="/impact" className="text-sm font-semibold text-[#A9BFA5] hover:text-white inline-flex items-center gap-1">
                View full impact report <ArrowRight size={15} />
              </Link>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
              {[
                { label: 'Food Rescued', value: impact?.totalFoodRescuedKg, decimals: 1, suffix: ' kg' },
                { label: 'Est. Meals Provided*', value: impact?.estimatedMealsProvided, decimals: 0, suffix: '' },
                { label: 'Completed Donations', value: impact?.completedDonations, decimals: 0, suffix: '' },
                { label: 'Organizations Supported', value: impact?.supportedOrganizations, decimals: 0, suffix: '' },
              ].map((stat) => (
                <div key={stat.label} className="rounded-xl bg-white/[0.07] border border-white/15 p-5">
                  <p className="text-xs font-medium text-[#A9BFA5]">{stat.label}</p>
                  <p className="font-display text-2xl sm:text-3xl font-extrabold text-white mt-1.5">
                    {impact ? (
                      <AnimatedNumber value={stat.value} decimals={stat.decimals} suffix={stat.suffix} />
                    ) : (
                      '—'
                    )}
                  </p>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-[#A9BFA5]/80 mt-4">
              *Estimated meals are derived directly from rescued quantities using the platform’s configurable meals-per-kg ratio.
            </p>
          </div>
        </section>

        {/* Interactive Food Donation Journey */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#C97952]">End-to-End Journey</span>
            <h2 className="font-display text-3xl font-extrabold text-[#234B36] mt-2">
              How every rescue stays safe and accountable
            </h2>
            <p className="text-[#5c655d] mt-3 text-sm sm:text-base">
              Select a stage below to inspect how food moves from surplus kitchen to verified recipient.
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
            {JOURNEY_STEPS.map((item, idx) => {
              const active = idx === activeStepIdx
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveStepIdx(idx)}
                  className={`text-left rounded-xl border p-4 transition-all cursor-pointer ${
                    active
                      ? 'border-[#234B36] bg-[#234B36] text-white shadow-md'
                      : 'border-[#e4e1d5] bg-white text-[#234B36] hover:border-[#A9BFA5]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${active ? 'bg-white/15 text-white' : 'bg-[#EFEBDD] text-[#234B36]'}`}>
                      <item.icon size={18} />
                    </span>
                    <span className={`font-display text-lg font-extrabold ${active ? 'text-[#A9BFA5]' : 'text-[#A9BFA5]/70'}`}>
                      {item.step}
                    </span>
                  </div>
                  <p className={`font-display text-sm sm:text-base font-bold ${active ? 'text-white' : 'text-[#234B36]'}`}>
                    {item.title}
                  </p>
                  <p className={`text-[11px] mt-0.5 ${active ? 'text-[#A9BFA5]' : 'text-[#788078]'}`}>
                    {item.actor}
                  </p>
                </button>
              )
            })}
          </div>

          <div className="card p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 border-[#d8dfcf]">
            <div className="space-y-2.5 max-w-2xl">
              <div className="flex items-center gap-2.5">
                <StatusBadge status={currentStep.badge} />
                <span className="text-xs font-semibold text-[#788078]">Stage {currentStep.step} · {currentStep.actor}</span>
              </div>
              <h3 className="font-display text-2xl font-bold text-[#234B36]">{currentStep.title}</h3>
              <p className="text-sm sm:text-base text-[#5c655d] leading-relaxed">{currentStep.summary}</p>
            </div>
            <div className="w-full md:w-72 rounded-xl border border-[#dfe8d8] bg-[#F8F6EF] p-4 shrink-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#4F7957] flex items-center gap-1.5">
                <ShieldCheck size={14} /> Built-in Safeguard
              </p>
              <p className="mt-1.5 text-xs text-[#29332C] leading-relaxed">{currentStep.safeguard}</p>
            </div>
          </div>
        </section>

        {/* How Volunteers Contribute */}
        <section className="bg-[#EFEBDD] border-y border-[#e0dac6] py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-5">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#C97952]">Volunteer Logistics</span>
              <h2 className="font-display text-3xl font-extrabold text-[#234B36] leading-tight">
                Deliver surplus food on your schedule, with total clarity
              </h2>
              <p className="text-sm sm:text-base text-[#5c655d] leading-relaxed">
                AAHARYA never forces assignments. Volunteers browse open deliveries, review pickup/drop-off addresses, road distance, and food handling requirements—then independently accept tasks that fit their availability.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
                {[
                  { icon: Route, title: 'Route Preview', desc: 'Inspect road distance and travel time before claiming.' },
                  { icon: Navigation, title: 'Live GPS Tracking', desc: 'Optional real-time location sharing via WebSocket.' },
                  { icon: KeyRound, title: 'OTP Handoffs', desc: 'Verify pickup and drop-off securely in seconds.' },
                  { icon: Clock, title: 'Flexible Availability', desc: 'Toggle Available, Busy, or Offline anytime.' },
                ].map((item) => (
                  <div key={item.title} className="rounded-xl border border-[#dcd7c4] bg-white p-4">
                    <item.icon size={18} className="text-[#4F7957]" />
                    <h3 className="font-display text-sm font-bold text-[#234B36] mt-2">{item.title}</h3>
                    <p className="text-xs text-[#788078] mt-1">{item.desc}</p>
                  </div>
                ))}
              </div>
              <div className="pt-2">
                <Link to="/register?role=VOLUNTEER" className="btn-primary px-6 py-3">
                  Become a Volunteer <ArrowRight size={16} />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-2xl border border-[#d8d3c1] shadow-md bg-white">
                <img
                  src="https://images.unsplash.com/photo-1532629345422-7515f3d16bb6?auto=format&fit=crop&w=1000&q=85"
                  alt="Volunteers coordinating food rescue deliveries together"
                  className="h-[340px] sm:h-[420px] w-full object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Built for Every Partner */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="font-display text-3xl font-extrabold text-[#234B36]">Built for every partner in the chain</h2>
            <p className="text-[#5c655d] mt-2 text-sm sm:text-base">
              Dedicated dashboards and permissions for donors, recipient organizations, and volunteers.
            </p>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {[
              {
                title: 'Food Donors',
                subtitle: 'Restaurants, hotels, bakeries & caterers',
                points: ['Publish surplus listings with safety metadata', 'Approve or decline requests without overbooking', 'Track OTP-verified pickups and rescued volume'],
                cta: 'Register as Donor',
                to: '/register?role=DONOR',
                img: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80',
              },
              {
                title: 'Recipient Organizations',
                subtitle: 'NGOs, shelters, orphanages & community kitchens',
                points: ['Discover nearby food by category & deadline', 'Request exact quantities with instant reservation', 'Inspect and confirm received deliveries'],
                cta: 'Join as Recipient',
                to: '/register?role=RECIPIENT',
                img: 'https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?auto=format&fit=crop&w=800&q=80',
              },
              {
                title: 'Volunteers',
                subtitle: 'Local drivers, students & community helpers',
                points: ['Review open tasks, routes & deadlines first', 'Use Google Maps navigation & live GPS updates', 'Build verified delivery history & impact totals'],
                cta: 'Join as Volunteer',
                to: '/register?role=VOLUNTEER',
                img: 'https://images.unsplash.com/photo-1559027615-cd4628902d4a?auto=format&fit=crop&w=800&q=80',
              },
            ].map((role) => (
              <div key={role.title} className="card overflow-hidden flex flex-col">
                <img src={role.img} alt={role.title} className="h-48 w-full object-cover" />
                <div className="p-6 flex-1 flex flex-col">
                  <h3 className="font-display text-xl font-bold text-[#234B36]">{role.title}</h3>
                  <p className="text-xs font-medium text-[#C97952] mt-1">{role.subtitle}</p>
                  <ul className="mt-4 space-y-2.5 text-sm text-[#29332C] flex-1">
                    {role.points.map((pt) => (
                      <li key={pt} className="flex items-start gap-2">
                        <CheckCircle2 size={16} className="text-[#4F7957] shrink-0 mt-0.5" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                  <Link to={role.to} className="btn-primary w-full mt-6">
                    {role.cta} <ArrowRight size={16} />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Featured Donations */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-16 sm:pb-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-[#C97952]">Available Now</span>
              <h2 className="font-display text-3xl font-extrabold text-[#234B36] mt-1">Featured surplus donations</h2>
            </div>
            <Link to="/explore" className="btn-secondary">
              Explore all donations <ArrowRight size={16} />
            </Link>
          </div>
          {featured.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {featured.map((d) => (
                <Link key={d.id} to={`/donations/${d.id}`} className="card p-5 hover:border-[#4F7957] flex flex-col">
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-xs font-semibold text-[#234B36] bg-[#e7f1e8] px-2.5 py-0.5 rounded-full">
                      {d.category || 'Food'}
                    </span>
                    {d.urgent ? <StatusBadge status="URGENT" /> : <StatusBadge status={d.status} />}
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#234B36] line-clamp-1">{d.title}</h3>
                  <p className="text-sm text-[#788078] mt-1 line-clamp-2 flex-1">
                    {d.description || 'Surplus food ready for safe collection.'}
                  </p>
                  <div className="mt-4 pt-3 border-t border-[#efece2] space-y-1.5 text-xs text-[#788078]">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#234B36]">{d.availableQuantity} {d.unit} available</span>
                      <span>by {d.donorName}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <MapPin size={13} className="text-[#C97952]" />
                      <span className="truncate">{d.city || d.pickupAddress || 'Location provided on request'}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Clock size={13} className={d.urgent ? 'text-[#C97952]' : 'text-[#4F7957]'} />
                      <span>Deadline: {formatDateTime(d.collectionDeadline)}</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="card p-10 text-center border-dashed border-[#c9cbbd] bg-white">
              <UtensilsCrossed size={28} className="mx-auto text-[#A9BFA5] mb-2" />
              <p className="font-display font-bold text-[#234B36]">No live donations listed right now</p>
              <p className="text-sm text-[#788078] mt-1 max-w-md mx-auto">
                Once donors publish surplus food in the platform, active listings appear here in real time.
              </p>
              <Link to="/register?role=DONOR" className="btn-primary mt-5">Publish the first donation</Link>
            </div>
          )}
        </section>

        {/* Bottom CTA */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-20">
          <div className="rounded-2xl bg-[#234B36] text-white p-8 sm:p-12 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="max-w-xl">
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
                Ready to reduce food waste in your community?
              </h2>
              <p className="text-[#A9BFA5] mt-2 text-sm sm:text-base">
                Join AAHARYA as a food donor, recipient organization, or volunteer today.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link to="/register" className="btn-accent px-6 py-3">Create Free Account</Link>
              <Link to="/how-it-works" className="btn-secondary bg-white/10 text-white border-white/20 hover:bg-white/20 px-6 py-3">
                Learn More
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
