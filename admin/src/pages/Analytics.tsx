import { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, Timestamp } from 'firebase/firestore';
import { db } from '../firebase/config';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { TrendingUp, DollarSign, ShoppingBag, Clock, Package } from 'lucide-react';
import { format, subDays, startOfDay, endOfDay } from 'date-fns';

type Order = {
  id: string;
  status: string;
  subtotal: number;
  items: { name: string; qty: number; price: number }[];
  createdAt: any;
};

type DayData = {
  day: string;
  orders: number;
  revenue: number;
};

export default function Analytics() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Get orders from the last 7 days (excluding cancelled)
    const sevenDaysAgo = Timestamp.fromDate(startOfDay(subDays(new Date(), 6)));

    const q = query(
      collection(db, 'orders'),
      where('createdAt', '>=', sevenDaysAgo)
    );

    const unsub = onSnapshot(q, (snap) => {
      const fetched: Order[] = [];
      snap.forEach(d => fetched.push({ id: d.id, ...d.data() } as Order));
      setOrders(fetched);
      setLoading(false);
    });

    return () => unsub();
  }, []);

  // Separate listener for pending count (all time, not just 7 days)
  useEffect(() => {
    const q = query(
      collection(db, 'orders'),
      where('status', '==', 'pending')
    );
    const unsub = onSnapshot(q, (snap) => {
      setPendingCount(snap.size);
    });
    return () => unsub();
  }, []);

  // Filter out cancelled for stats
  const validOrders = orders.filter(o => o.status !== 'cancelled');

  // Today's orders
  const todayStart = startOfDay(new Date());
  const todayEnd = endOfDay(new Date());
  const todaysOrders = validOrders.filter(o => {
    if (!o.createdAt) return false;
    const d = o.createdAt.toDate();
    return d >= todayStart && d <= todayEnd;
  });

  // This week stats
  const totalOrders = validOrders.length;
  const totalRevenue = validOrders.reduce((sum, o) => sum + (o.subtotal || 0), 0);
  const avgOrderValue = totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0;

  // Bar chart data: orders per day for last 7 days
  const chartData: DayData[] = [];
  for (let i = 6; i >= 0; i--) {
    const day = subDays(new Date(), i);
    const dayStart = startOfDay(day);
    const dayEnd = endOfDay(day);
    const dayOrders = validOrders.filter(o => {
      if (!o.createdAt) return false;
      const d = o.createdAt.toDate();
      return d >= dayStart && d <= dayEnd;
    });
    chartData.push({
      day: format(day, 'EEE'),
      orders: dayOrders.length,
      revenue: dayOrders.reduce((sum, o) => sum + (o.subtotal || 0), 0),
    });
  }

  // Top 5 best-selling items
  const itemCounts: Record<string, number> = {};
  validOrders.forEach(o => {
    o.items?.forEach(item => {
      itemCounts[item.name] = (itemCounts[item.name] || 0) + item.qty;
    });
  });
  const topItems = Object.entries(itemCounts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5);
  const maxQty = topItems.length > 0 ? topItems[0][1] : 1;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-neutral-400 animate-pulse">Loading analytics...</div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto h-full flex flex-col text-neutral-800 dark:text-neutral-200">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">Analytics</h1>
        <p className="text-neutral-500 dark:text-neutral-400 text-sm">Last 7 days overview</p>
      </div>

      <div className="flex-1 overflow-y-auto pb-10 space-y-6">
        {/* Pending Alert */}
        {pendingCount > 0 && (
          <div className="flex items-center gap-3 p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl">
            <div className="w-10 h-10 bg-amber-500 text-white rounded-full flex items-center justify-center font-bold text-lg shrink-0">
              {pendingCount}
            </div>
            <div>
              <p className="font-semibold text-amber-800 dark:text-amber-300">
                Pending orders needing attention
              </p>
              <p className="text-sm text-amber-600 dark:text-amber-400">
                These orders are waiting to be accepted
              </p>
            </div>
          </div>
        )}

        {/* Stats Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            icon={<ShoppingBag size={20} />}
            label="Today's Orders"
            value={todaysOrders.length.toString()}
            accent="text-blue-600 dark:text-blue-400"
            bg="bg-blue-50 dark:bg-blue-900/20"
          />
          <StatCard
            icon={<Package size={20} />}
            label="Week's Orders"
            value={totalOrders.toString()}
            accent="text-indigo-600 dark:text-indigo-400"
            bg="bg-indigo-50 dark:bg-indigo-900/20"
          />
          <StatCard
            icon={<DollarSign size={20} />}
            label="Week's Revenue"
            value={`PKR ${totalRevenue.toLocaleString()}`}
            accent="text-green-600 dark:text-green-400"
            bg="bg-green-50 dark:bg-green-900/20"
          />
          <StatCard
            icon={<TrendingUp size={20} />}
            label="Avg Order Value"
            value={`PKR ${avgOrderValue.toLocaleString()}`}
            accent="text-amber-600 dark:text-amber-400"
            bg="bg-amber-50 dark:bg-amber-900/20"
          />
        </div>

        {/* Chart + Top Items Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Bar Chart */}
          <div className="lg:col-span-2 bg-white dark:bg-neutral-800 rounded-xl border border-neutral-200 dark:border-neutral-700 p-5 shadow-sm">
            <h3 className="text-sm font-bold text-neutral-500 dark:text-neutral-400 uppercase tracking-wider mb-4">
              Orders per Day
            </h3>
            {totalOrders === 0 ? (
              <div className="h-52 flex items-center justify-center text-neutral-400">
                No orders in the last 7 days
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={chartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-neutral-200 dark:text-neutral-700" />
                  <XAxis dataKey="day" tick={{ fontSize: 12 }} stroke="currentColor" className="text-neutral-400" />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="currentColor" className="text-neutral-400" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--tw-bg-opacity, #fff)',
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px',
                      fontSize: '13px',
                    }}
                    formatter={(value: number, name: string) => [
                      name === 'revenue' ? `PKR ${value.toLocaleString()}` : value,
                      name === 'revenue' ? 'Revenue' : 'Orders'
                    ]}
                  />
                  <Bar dataKey="orders" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Top 5 Items */}
          <div className="bg-white dark:bg-neutral-800 rounded-xl border border-neutral-200 dark:border-neutral-700 p-5 shadow-sm">
            <h3 className="text-sm font-bold text-neutral-500 dark:text-neutral-400 uppercase tracking-wider mb-4">
              Top 5 Best Sellers
            </h3>
            {topItems.length === 0 ? (
              <div className="h-52 flex items-center justify-center text-neutral-400 text-sm">
                No sales data yet
              </div>
            ) : (
              <div className="space-y-4">
                {topItems.map(([name, qty], i) => (
                  <div key={name}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="font-medium text-neutral-700 dark:text-neutral-300 truncate mr-2">
                        <span className="text-neutral-400 mr-1.5">#{i + 1}</span>
                        {name}
                      </span>
                      <span className="text-neutral-500 dark:text-neutral-400 shrink-0">{qty} sold</span>
                    </div>
                    <div className="w-full h-2 bg-neutral-100 dark:bg-neutral-700 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-500 rounded-full transition-all"
                        style={{ width: `${(qty / maxQty) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, accent, bg }: {
  icon: React.ReactNode;
  label: string;
  value: string;
  accent: string;
  bg: string;
}) {
  return (
    <div className="bg-white dark:bg-neutral-800 rounded-xl border border-neutral-200 dark:border-neutral-700 p-4 shadow-sm">
      <div className={`w-9 h-9 ${bg} rounded-lg flex items-center justify-center ${accent} mb-3`}>
        {icon}
      </div>
      <p className="text-xs text-neutral-500 dark:text-neutral-400 font-medium uppercase tracking-wider">{label}</p>
      <p className="text-xl font-bold text-neutral-900 dark:text-white mt-1">{value}</p>
    </div>
  );
}
