import { Mail, MapPin, Phone, ShieldCheck } from 'lucide-react'
import Navbar from '../../components/common/Navbar'
import Footer from '../../components/common/Footer'

export default function Contact() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8F6EF]">
      <Navbar />
      <main className="flex-1 mx-auto max-w-5xl w-full px-4 sm:px-6 lg:px-8 py-14 space-y-10">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-[#C97952]">Contact</span>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#234B36] mt-1">Get in touch with AAHARYA</h1>
          <p className="text-[#788078] mt-2">Questions about partnering, onboarding your NGO, or volunteering?</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="card p-6 space-y-2">
            <Mail size={22} className="text-[#4F7957]" />
            <h3 className="font-display font-bold text-[#234B36]">Email</h3>
            <p className="text-sm text-[#788078]">hello@aaharya.org</p>
          </div>
          <div className="card p-6 space-y-2">
            <Phone size={22} className="text-[#4F7957]" />
            <h3 className="font-display font-bold text-[#234B36]">Phone</h3>
            <p className="text-sm text-[#788078]">+91 80000 00000</p>
          </div>
          <div className="card p-6 space-y-2">
            <MapPin size={22} className="text-[#C97952]" />
            <h3 className="font-display font-bold text-[#234B36]">Region</h3>
            <p className="text-sm text-[#788078]">Serving communities across India</p>
          </div>
        </div>

        <div className="card p-6 bg-[#EFEBDD] border-[#d8d3c1] flex items-start gap-3">
          <ShieldCheck size={20} className="text-[#234B36] shrink-0 mt-0.5" />
          <p className="text-sm text-[#29332C]">
            Already registered and need to report a food safety concern or delivery issue? Log in to your dashboard and submit a report directly to our administrator queue for immediate tracking.
          </p>
        </div>
      </main>
      <Footer />
    </div>
  )
}
