import { Link } from 'react-router-dom'
import { UtensilsCrossed, Search, CheckCircle2, Truck, ShieldCheck, ClipboardCheck, ArrowRight } from 'lucide-react'
import Navbar from '../../components/common/Navbar'
import Footer from '../../components/common/Footer'
import Seo from '../../components/common/Seo'

const WORKFLOWS = [
  {
    title: 'For Food Donors',
    badge: 'Restaurants · Hotels · Supermarkets · Caterers',
    cta: 'Register as Donor',
    to: '/register?role=DONOR',
    steps: [
      { icon: UtensilsCrossed, title: 'Publish surplus listing', desc: 'Add food title, category, quantity, preparation time, expiry deadline, allergens, storage conditions, and pickup window.' },
      { icon: ClipboardCheck, title: 'Review incoming requests', desc: 'Verified recipient organizations request the quantity they need. Approve or decline with a single click.' },
      { icon: ShieldCheck, title: 'Hand over with OTP', desc: 'Share the 6-digit pickup OTP with the assigned volunteer to confirm safe collection.' },
      { icon: CheckCircle2, title: 'Track real impact', desc: 'Follow delivery status through completion and see verified donation history on your dashboard.' },
    ],
  },
  {
    title: 'For Recipient Organizations',
    badge: 'NGOs · Orphanages · Shelters · Community Kitchens',
    cta: 'Register as Recipient',
    to: '/register?role=RECIPIENT',
    steps: [
      { icon: Search, title: 'Discover available food', desc: 'Filter live donations by category, city, quantity, and urgency before their collection deadline.' },
      { icon: ClipboardCheck, title: 'Request required quantity', desc: 'Submit requests up to the available remaining quantity with optional pickup notes.' },
      { icon: Truck, title: 'Track delivery & share OTP', desc: 'Once approved and assigned to a volunteer, share the delivery OTP upon arrival.' },
      { icon: CheckCircle2, title: 'Inspect & confirm receipt', desc: 'Inspect food quality before accepting and confirm receipt to close the loop.' },
    ],
  },
  {
    title: 'For Volunteers',
    badge: 'Community Drivers · Students · Local Helpers',
    cta: 'Become a Volunteer',
    to: '/register?role=VOLUNTEER',
    steps: [
      { icon: Search, title: 'Browse open assignments', desc: 'View approved food requests awaiting pickup and delivery with full pickup/drop-off details.' },
      { icon: Truck, title: 'Accept & pick up', desc: 'Claim an assignment, visit the donor, and enter the donor’s pickup OTP to mark PICKED UP.' },
      { icon: ShieldCheck, title: 'Deliver safely', desc: 'Transport food to the recipient organization and verify drop-off with their delivery OTP.' },
      { icon: CheckCircle2, title: 'Build contribution record', desc: 'Track all completed rescues and community impact from your volunteer dashboard.' },
    ],
  },
]

export default function HowItWorks() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8F6EF]">
      <Seo
        title="How AAHARYA Works | Donate, Request and Deliver Food"
        description="See how donors publish surplus food, recipients request it, and volunteers deliver it safely."
        path="/how-it-works"
      />
      <Navbar />
      <main className="flex-1 mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8 py-14 space-y-14">
        <div className="max-w-2xl">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#C97952]">How It Works</span>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#234B36] mt-2">
            Three roles. One transparent rescue workflow.
          </h1>
          <p className="text-[#788078] mt-3 leading-relaxed">
            Every step is recorded in our donation status timeline and guarded by atomic quantity checks and OTP verification.
          </p>
        </div>

        <div className="space-y-10">
          {WORKFLOWS.map((wf) => (
            <section key={wf.title} className="card p-6 sm:p-8">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#efece2]">
                <div>
                  <span className="text-xs font-semibold text-[#4F7957]">{wf.badge}</span>
                  <h2 className="font-display text-2xl font-bold text-[#234B36] mt-1">{wf.title}</h2>
                </div>
                <Link to={wf.to} className="btn-primary shrink-0">{wf.cta} <ArrowRight size={16} /></Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-6">
                {wf.steps.map((s, idx) => (
                  <div key={s.title} className="space-y-2.5">
                    <div className="flex items-center gap-2.5">
                      <div className="h-9 w-9 rounded-lg bg-[#EFEBDD] text-[#234B36] flex items-center justify-center">
                        <s.icon size={18} />
                      </div>
                      <span className="text-xs font-bold text-[#C97952]">STEP {idx + 1}</span>
                    </div>
                    <h3 className="font-display text-base font-bold text-[#234B36]">{s.title}</h3>
                    <p className="text-sm text-[#788078] leading-relaxed">{s.desc}</p>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  )
}
