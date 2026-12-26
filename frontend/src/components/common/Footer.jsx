import { Link } from 'react-router-dom'
import { Mail, MapPin, Phone } from 'lucide-react'

export default function Footer() {
  return (
    <footer className="bg-[#234B36] text-[#F8F6EF]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          <div className="space-y-4">
            <Link to="/" className="flex items-center gap-2.5">
              <img
                src="/assets/aaharya-logo.jpg"
                alt="AAHARYA"
                className="h-10 w-10 rounded-full object-cover border border-[#A9BFA5]/60"
              />
              <span className="font-display text-lg font-extrabold tracking-wide text-white">
                AAHARYA
              </span>
            </Link>
            <p className="text-sm text-[#A9BFA5] leading-relaxed">
              Nourishing Lives. Reducing Food Waste. Connecting surplus food donors with trusted recipient organizations and volunteers.
            </p>
          </div>

          <div>
            <h4 className="font-display text-sm font-semibold uppercase tracking-wider text-white mb-4">Platform</h4>
            <ul className="space-y-2.5 text-sm text-[#A9BFA5]">
              <li><Link to="/" className="hover:text-white">Home</Link></li>
              <li><Link to="/how-it-works" className="hover:text-white">How It Works</Link></li>
              <li><Link to="/explore" className="hover:text-white">Explore Donations</Link></li>
              <li><Link to="/impact" className="hover:text-white">Impact</Link></li>
              <li><Link to="/about" className="hover:text-white">About Us</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-sm font-semibold uppercase tracking-wider text-white mb-4">Get Involved</h4>
            <ul className="space-y-2.5 text-sm text-[#A9BFA5]">
              <li><Link to="/register?role=DONOR" className="hover:text-white">Donate Surplus Food</Link></li>
              <li><Link to="/register?role=RECIPIENT" className="hover:text-white">Find Food Support</Link></li>
              <li><Link to="/register?role=VOLUNTEER" className="hover:text-white">Become a Volunteer</Link></li>
              <li><Link to="/login" className="hover:text-white">Partner Login</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-sm font-semibold uppercase tracking-wider text-white mb-4">Contact</h4>
            <ul className="space-y-2.5 text-sm text-[#A9BFA5]">
              <li className="flex items-center gap-2"><Mail size={15} /> hello@aaharya.org</li>
              <li className="flex items-center gap-2"><Phone size={15} /> +91 80000 00000</li>
              <li className="flex items-center gap-2"><MapPin size={15} /> India</li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/15 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#A9BFA5]">
          <span>© 2026 AAHARYA. Nourishing Lives. Reducing Food Waste.</span>
          <span>Food safety note: All recipients must inspect food before distribution.</span>
        </div>
      </div>
    </footer>
  )
}
