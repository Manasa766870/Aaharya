import { HeartHandshake, Leaf, ShieldCheck, Users } from 'lucide-react'
import Navbar from '../../components/common/Navbar'
import Footer from '../../components/common/Footer'
import Seo from '../../components/common/Seo'

export default function About() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8F6EF]">
      <Seo
        title="About AAHARYA | Food Rescue and Redistribution"
        description="Learn how AAHARYA connects food donors, recipient organizations, and volunteers to reduce food waste."
        path="/about"
      />
      <Navbar />
      <main className="flex-1 mx-auto max-w-6xl w-full px-4 sm:px-6 lg:px-8 py-14 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#C97952]">About AAHARYA</span>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#234B36]">
              Nourishing Lives. Reducing Food Waste.
            </h1>
            <p className="text-[#788078] leading-relaxed">
              Every day, tons of edible surplus food from restaurants, hotels, bakeries, supermarkets, and community events go uncollected while local shelters, orphanages, and community kitchens struggle to meet daily needs.
            </p>
            <p className="text-[#788078] leading-relaxed">
              AAHARYA bridges that gap with a structured, auditable food rescue platform — emphasizing food safety transparency, role-based accountability, and real-time handoff tracking.
            </p>
          </div>
          <div className="lg:col-span-6">
            <img
              src="https://images.unsplash.com/photo-1464226184884-fa280b87c399?auto=format&fit=crop&w=1000&q=80"
              alt="Fresh harvested produce for community sharing"
              className="rounded-2xl border border-[#e4e1d5] shadow-md w-full h-80 object-cover"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { icon: Leaf, title: 'Sustainability', desc: 'Reducing avoidable food waste lowers methane emissions and conserves agricultural resources.' },
            { icon: ShieldCheck, title: 'Safety & Trust', desc: 'Prep times, expiry deadlines, allergens, donor declarations, and inspection before acceptance.' },
            { icon: Users, title: 'Community First', desc: 'Designed around real workflows for NGOs, donors, and local volunteers.' },
            { icon: HeartHandshake, title: 'Transparency', desc: 'Every metric is database-backed and every handoff is recorded in status history.' },
          ].map((v) => (
            <div key={v.title} className="card p-6 space-y-3">
              <div className="h-10 w-10 rounded-xl bg-[#EFEBDD] text-[#234B36] flex items-center justify-center">
                <v.icon size={20} />
              </div>
              <h3 className="font-display text-lg font-bold text-[#234B36]">{v.title}</h3>
              <p className="text-sm text-[#788078] leading-relaxed">{v.desc}</p>
            </div>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  )
}
