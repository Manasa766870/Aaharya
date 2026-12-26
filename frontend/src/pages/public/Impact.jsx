import { useEffect, useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { Info } from 'lucide-react'
import Navbar from '../../components/common/Navbar'
import Footer from '../../components/common/Footer'
import Loader from '../../components/common/Loader'
import { userService } from '../../services/userService'
import { formatNumber } from '../../utils/format'
import Seo from '../../components/common/Seo'

export default function Impact() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    userService.publicImpact()
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F6EF]">
      <Seo
        title="AAHARYA Impact | Database-Backed Food Rescue Metrics"
        description="View live, database-backed food rescue metrics, completed donations, active listings, and community impact."
        path="/impact"
      />
      <Navbar />
      <main className="flex-1 mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8 py-14 space-y-10">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-[#C97952]">Real-Time Impact</span>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#234B36] mt-1">
            Measurable food rescue transparency
          </h1>
          <p className="text-[#788078] mt-2 max-w-2xl">
            All metrics below are queried directly from the AAHARYA database — never hardcoded.
          </p>
        </div>

        {loading ? (
          <Loader label="Calculating live impact metrics…" />
        ) : !data ? (
          <div className="card p-10 text-center text-sm text-[#788078]">
            Unable to reach the backend API right now. Start the Spring Boot server and MySQL to view live metrics.
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                { label: 'Total Food Rescued (Verified)', value: `${formatNumber(data.totalFoodRescuedKg, 1)} kg`, accent: false },
                { label: 'Estimated Meals Provided*', value: formatNumber(data.estimatedMealsProvided, 0), accent: true },
                { label: 'Completed Donations', value: formatNumber(data.completedDonations), accent: false },
                { label: 'Active Listings', value: formatNumber(data.activeDonations), accent: false },
                { label: 'Recipient Organizations', value: formatNumber(data.supportedOrganizations), accent: false },
                { label: 'Active Donors', value: formatNumber(data.activeDonors), accent: false },
                { label: 'Active Volunteers', value: formatNumber(data.activeVolunteers), accent: false },
                { label: 'Food Categories', value: formatNumber(data.categories?.length || 0), accent: false },
              ].map((s) => (
                <div key={s.label} className={`card p-5 ${s.accent ? 'bg-[#EFEBDD] border-[#d8d3c1]' : ''}`}>
                  <p className="text-xs font-medium text-[#788078]">{s.label}</p>
                  <p className="font-display text-3xl font-extrabold text-[#234B36] mt-1.5">{s.value}</p>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-[#d8d3c1] bg-[#EFEBDD] p-4 flex items-start gap-3 text-xs text-[#29332C]">
              <Info size={16} className="text-[#4F7957] shrink-0 mt-0.5" />
              <span>
                <strong>Methodology note:</strong> Rescued quantity and completed donations reflect actual database records.
                <strong> *Estimated meals provided</strong> is calculated from rescued quantity multiplied by the platform setting
                (default: 3 meals/kg) and is clearly distinguished from verified meal counts.
              </span>
            </div>

            <div className="card p-6">
              <h2 className="font-display text-lg font-bold text-[#234B36] mb-5">Donations by Category</h2>
              {data.categories?.length > 0 ? (
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.categories}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e4e1d5" />
                      <XAxis dataKey="category" tick={{ fill: '#788078', fontSize: 12 }} />
                      <YAxis allowDecimals={false} tick={{ fill: '#788078', fontSize: 12 }} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#234B36" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="text-sm text-[#788078] py-10 text-center">No donations published yet.</p>
              )}
            </div>
          </>
        )}
      </main>
      <Footer />
    </div>
  )
}
