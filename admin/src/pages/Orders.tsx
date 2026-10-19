import { useEffect, useState } from "react";
import { collection, query, orderBy, onSnapshot, doc, updateDoc, deleteDoc, setDoc, arrayUnion } from 'firebase/firestore';
import { getMessaging, getToken } from 'firebase/messaging';
import { db } from '../firebase/config';
import { formatDistanceToNow } from 'date-fns';
import { Search, Bike, MapPin, Trash2, PackageOpen, X, Phone, Moon, Sun, Monitor, Printer, Bell } from 'lucide-react';
import clsx from 'clsx';

type Order = {
  id: string;
  orderCode: string;
  orderType: 'delivery' | 'pickup';
  status: 'pending' | 'preparing' | 'out_for_delivery' | 'delivered' | 'cancelled';
  guestName?: string;
  guestPhone?: string;
  phone: string;
  items: any[];
  subtotal: number;
  deliveryFee?: number;
  zone?: string;
  address?: string;
  notes?: string;
  createdAt: any;
  userId?: string;
  pushToken?: string;
  cancelReason?: string;
};

const statusColors = {
  pending: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-200 border-yellow-200 dark:border-yellow-800',
  preparing: 'bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-200 border-blue-200 dark:border-blue-800',
  out_for_delivery: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/50 dark:text-indigo-200 border-indigo-200 dark:border-indigo-800',
  delivered: 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-200 border-green-200 dark:border-green-800',
  cancelled: 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-200 border-red-200 dark:border-red-800',
};

const statusLabels = {
  pending: 'Pending',
  preparing: 'Preparing',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

type Theme = 'light' | 'dark' | 'system';

export default function Orders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [filter, setFilter] = useState('All');
  const [searchPhone, setSearchPhone] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const [acceptingOrders, setAcceptingOrders] = useState(true);
  const [theme, setTheme] = useState<Theme>(
    (localStorage.getItem('theme') as Theme) || 'system'
  );

  const [cancelModalOrder, setCancelModalOrder] = useState<Order | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [isCancelling, setIsCancelling] = useState(false);

  useEffect(() => {
    let unsubStore: (() => void) | undefined;
    let unsubOrders: (() => void) | undefined;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    let disposed = false;

    // Listener errors (permission-denied, expired token, network) terminate an
    // onSnapshot silently, so re-subscribe after a short delay.
    const subscribe = () => {
      if (disposed) return;
      const retry = (label: string) => (err: unknown) => {
        console.error(`${label} listener failed, retrying`, err);
        unsubStore?.();
        unsubOrders?.();
        clearTimeout(retryTimer);
        retryTimer = setTimeout(subscribe, 5000);
      };

      unsubStore = onSnapshot(doc(db, 'settings', 'store'), (snap) => {
        if (snap.exists()) {
          setAcceptingOrders(snap.data().acceptingOrders ?? true);
        }
      }, retry('settings'));

      const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
      unsubOrders = onSnapshot(q, (snap) => {
        const fetched: Order[] = [];
        snap.forEach(d => fetched.push({ id: d.id, ...d.data() } as Order));
        setOrders(fetched);
      }, retry('orders'));
    };

    subscribe();

    return () => {
      disposed = true;
      clearTimeout(retryTimer);
      unsubStore?.();
      unsubOrders?.();
    };
  }, []);

  // Handle Theme
  useEffect(() => {
    const root = window.document.documentElement;
    root.classList.remove('light', 'dark');

    if (theme === 'system') {
      const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      root.classList.add(systemTheme);
    } else {
      root.classList.add(theme);
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  const enableFCM = async () => {
    try {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        const messaging = getMessaging();
        const token = await getToken(messaging, { vapidKey: 'BIbmM1aIFvIMfA8kvwWrWctUC0yfm1wLScikvI8StBDYV-MnNVHhYxsGbArRPb0UVbLu1nOLHtYTv-RWx2UpESk' });
        await setDoc(doc(db, 'settings', 'adminTokens'), { tokens: arrayUnion(token) }, { merge: true });
        alert('Order Alerts Enabled! You will now receive push notifications for new orders.');
      } else {
        alert('Permission for notifications was denied.');
      }
    } catch (e) {
      console.error(e);
      alert('Failed to enable notifications. Ensure your VAPID Key is configured.');
    }
  };

  const handlePrint = (type: 'customer' | 'kitchen') => {
    document.body.setAttribute('data-print-type', type);
    window.print();
  };

  const toggleAcceptingOrders = async () => {
    try {
      await setDoc(doc(db, 'settings', 'store'), { acceptingOrders: !acceptingOrders }, { merge: true });
    } catch (e) {
      console.error('Failed to update acceptingOrders', e);
    }
  };

  const filteredOrders = orders.filter(o => {
    const matchFilter = filter === 'All' ? true : o.status === filter.toLowerCase().replace(/ /g, '_');
    const matchSearch = o.phone?.includes(searchPhone) || o.guestPhone?.includes(searchPhone);
    return matchFilter && matchSearch;
  });

  const handleUpdateStatus = async (orderId: string, newStatus: string) => {
    try {
      await updateDoc(doc(db, 'orders', orderId), { status: newStatus });
      setSelectedOrder(prev => prev && prev.id === orderId ? { ...prev, status: newStatus as any } : prev);
    } catch (e) {
      alert('Failed to update status');
    }
  };

  const submitCancelOrder = async () => {
    if (!cancelModalOrder) return;
    setIsCancelling(true);
    try {
      await updateDoc(doc(db, 'orders', cancelModalOrder.id), { status: 'cancelled', cancelReason: cancelReason.trim() });
      setSelectedOrder(prev => prev && prev.id === cancelModalOrder.id ? { ...prev, status: 'cancelled', cancelReason: cancelReason.trim() } : prev);

      if (cancelModalOrder.pushToken) {
        try {
          await fetch('https://exp.host/--/api/v2/push/send', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              to: cancelModalOrder.pushToken,
              title: 'Order Cancelled',
              body: `Your order ${cancelModalOrder.orderCode} was cancelled. ${cancelReason.trim() ? 'Reason: ' + cancelReason.trim() : ''}`,
              sound: 'default'
            })
          });
        } catch (e) {
          console.error('Push failed', e);
        }
      }
      setCancelModalOrder(null);
      setCancelReason('');
    } catch (e) {
      alert('Failed to cancel order');
    } finally {
      setIsCancelling(false);
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    if (!window.confirm('Are you sure you want to PERMANENTLY delete this order?')) return;
    try {
      await deleteDoc(doc(db, 'orders', orderId));
      setSelectedOrder(null);
    } catch (e) {
      alert('Failed to delete order');
    }
  };



  return (
    <div className="max-w-6xl mx-auto h-full flex flex-col text-neutral-800 dark:text-neutral-200 transition-colors">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">Orders</h1>
          <p className="text-neutral-500 dark:text-neutral-400 text-sm">Manage incoming orders in real-time</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={enableFCM}
            className="flex items-center gap-2 bg-indigo-500 hover:bg-indigo-600 text-white px-3 py-1.5 rounded-lg text-sm font-medium transition-colors"
          >
            <Bell size={16} /> Enable Order Alerts
          </button>

          {/* Theme Toggle */}
          <div className="flex items-center gap-1 bg-white dark:bg-neutral-800 p-1 rounded-lg border border-neutral-200 dark:border-neutral-700 shadow-sm transition-colors">
            <button onClick={() => setTheme('light')} className={clsx("p-1.5 rounded-md transition-colors", theme === 'light' ? 'bg-neutral-100 dark:bg-neutral-700 text-amber-500' : 'text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300')}>
              <Sun size={16} />
            </button>
            <button onClick={() => setTheme('dark')} className={clsx("p-1.5 rounded-md transition-colors", theme === 'dark' ? 'bg-neutral-100 dark:bg-neutral-700 text-indigo-500' : 'text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300')}>
              <Moon size={16} />
            </button>
            <button onClick={() => setTheme('system')} className={clsx("p-1.5 rounded-md transition-colors", theme === 'system' ? 'bg-neutral-100 dark:bg-neutral-700 text-neutral-800 dark:text-white' : 'text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300')}>
              <Monitor size={16} />
            </button>
          </div>

          <div className="flex items-center gap-3 bg-white dark:bg-neutral-800 p-2 rounded-lg border border-neutral-200 dark:border-neutral-700 shadow-sm transition-colors">
            <span className="text-sm font-medium text-neutral-700 dark:text-neutral-300">Accepting Orders</span>
            <button
              onClick={toggleAcceptingOrders}
              className={clsx("relative inline-flex h-6 w-11 items-center rounded-full transition-colors", acceptingOrders ? 'bg-green-500' : 'bg-neutral-400 dark:bg-neutral-600')}
            >
              <span className={clsx("inline-block h-4 w-4 transform rounded-full bg-white transition-transform", acceptingOrders ? 'translate-x-6' : 'translate-x-1')} />
            </button>
          </div>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col md:flex-row justify-between gap-4 mb-6">
        <div className="flex flex-wrap gap-2">
          {['All', 'Pending', 'Preparing', 'Out for Delivery', 'Delivered', 'Cancelled'].map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={clsx("px-4 py-2 rounded-full text-sm font-medium transition-colors border",
                filter === f
                  ? "bg-amber-500 text-white border-amber-500"
                  : "bg-white dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-700")}
            >
              {f}
            </button>
          ))}
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" size={18} />
          <input
            type="text"
            placeholder="Search by phone..."
            value={searchPhone}
            onChange={(e) => setSearchPhone(e.target.value)}
            className="pl-10 pr-4 py-2 bg-white dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 text-neutral-900 dark:text-white rounded-lg focus:ring-2 focus:ring-amber-500 outline-none w-full md:w-64 transition-colors"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-neutral-800 rounded-xl border border-neutral-200 dark:border-neutral-700 shadow-sm overflow-hidden flex-1 flex flex-col transition-colors">
        <div className="overflow-x-auto flex-1">
          <table className="w-full text-left border-collapse">
            <thead className="bg-neutral-50 dark:bg-neutral-900 sticky top-0 z-10 transition-colors">
              <tr>
                <th className="p-4 text-sm font-medium text-neutral-500 dark:text-neutral-400 border-b border-neutral-200 dark:border-neutral-700">Code</th>
                <th className="p-4 text-sm font-medium text-neutral-500 dark:text-neutral-400 border-b border-neutral-200 dark:border-neutral-700">Customer</th>
                <th className="p-4 text-sm font-medium text-neutral-500 dark:text-neutral-400 border-b border-neutral-200 dark:border-neutral-700">Type</th>
                <th className="p-4 text-sm font-medium text-neutral-500 dark:text-neutral-400 border-b border-neutral-200 dark:border-neutral-700">Total</th>
                <th className="p-4 text-sm font-medium text-neutral-500 dark:text-neutral-400 border-b border-neutral-200 dark:border-neutral-700">Status</th>
                <th className="p-4 text-sm font-medium text-neutral-500 dark:text-neutral-400 border-b border-neutral-200 dark:border-neutral-700">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-700">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-neutral-500 dark:text-neutral-400">No orders found.</td>
                </tr>
              ) : (
                filteredOrders.map(order => (
                  <tr
                    key={order.id}
                    onClick={() => setSelectedOrder(order)}
                    className="hover:bg-neutral-50 dark:hover:bg-neutral-700/50 cursor-pointer transition-colors"
                  >
                    <td className="p-4 font-bold text-neutral-700 dark:text-neutral-300">#{order.orderCode}</td>
                    <td className="p-4">
                      <div className="font-medium text-neutral-800 dark:text-neutral-200">{order.guestName || 'User'}</div>
                      <div className="text-xs text-neutral-500 dark:text-neutral-400">{order.phone}</div>
                    </td>
                    <td className="p-4">
                      {order.orderType === 'delivery' ? (
                        <div className="flex items-center gap-1 text-indigo-600 dark:text-indigo-400"><Bike size={16} /> Delivery</div>
                      ) : (
                        <div className="flex items-center gap-1 text-orange-600 dark:text-amber-500"><MapPin size={16} /> Pickup</div>
                      )}
                    </td>
                    <td className="p-4 font-medium text-neutral-800 dark:text-neutral-200">
                      PKR {(order.subtotal + (order.deliveryFee || 0)).toLocaleString()} <span className="text-xs text-neutral-400 dark:text-neutral-500 font-normal">({order.items.length} items)</span>
                    </td>
                    <td className="p-4">
                      <span className={clsx("px-2.5 py-1 rounded-full text-xs font-semibold uppercase tracking-wider border", statusColors[order.status])}>
                        {statusLabels[order.status]}
                      </span>
                    </td>
                    <td className="p-4 text-sm text-neutral-500 dark:text-neutral-400">
                      {order.createdAt ? formatDistanceToNow(order.createdAt.toDate(), { addSuffix: true }) : 'Just now'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Cancel Order Modal */}
      {cancelModalOrder && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-neutral-900/60 backdrop-blur-sm" onClick={() => !isCancelling && setCancelModalOrder(null)} />
          <div className="bg-white dark:bg-neutral-800 rounded-2xl shadow-xl w-full max-w-md overflow-hidden z-10 animate-in fade-in zoom-in-95 duration-200 border border-neutral-200 dark:border-neutral-700">
            <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900/50 flex justify-between items-center">
              <h2 className="text-lg font-bold text-neutral-900 dark:text-white">Cancel Order #{cancelModalOrder.orderCode}</h2>
              <button disabled={isCancelling} onClick={() => setCancelModalOrder(null)} className="p-2 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 rounded-full disabled:opacity-50">
                <X size={20} />
              </button>
            </div>
            <div className="p-6">
              <p className="text-sm text-neutral-600 dark:text-neutral-400 mb-4">
                Are you sure you want to cancel this order? You can optionally provide a reason for the customer.
              </p>
              <textarea
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Reason for cancellation (optional)..."
                className="w-full bg-neutral-50 dark:bg-neutral-900/50 border border-neutral-300 dark:border-neutral-600 rounded-lg p-3 text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:ring-2 focus:ring-amber-500 outline-none resize-none h-24 mb-6 transition-colors"
              />
              <div className="flex justify-end gap-3">
                <button
                  disabled={isCancelling}
                  onClick={() => setCancelModalOrder(null)}
                  className="px-4 py-2 font-medium text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-700 rounded-lg transition-colors disabled:opacity-50"
                >
                  Keep Order
                </button>
                <button
                  disabled={isCancelling}
                  onClick={submitCancelOrder}
                  className="px-4 py-2 font-medium bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
                >
                  {isCancelling ? 'Cancelling...' : 'Cancel Order'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Order Detail Modal */}
      {selectedOrder && !cancelModalOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 print:hidden">
          <div className="absolute inset-0 bg-neutral-900/40 backdrop-blur-sm" onClick={() => setSelectedOrder(null)} />
          <div className="bg-white dark:bg-neutral-800 rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col z-10 animate-in fade-in zoom-in-95 duration-200 border border-neutral-200 dark:border-neutral-700 transition-colors">

            <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-700 flex items-center justify-between bg-neutral-50 dark:bg-neutral-900/50 transition-colors">
              <div className="flex items-center gap-3">
                <h2 className="text-xl font-bold text-neutral-800 dark:text-white">Order #{selectedOrder.orderCode}</h2>
                <button
                  onClick={() => handlePrint('customer')}
                  className="ml-2 flex items-center gap-1.5 px-3 py-1.5 bg-neutral-200 hover:bg-neutral-300 dark:bg-neutral-700 dark:hover:bg-neutral-600 text-neutral-700 dark:text-neutral-200 rounded-md text-xs font-semibold transition-colors"
                >
                  <Printer size={14} /> Print Receipt (Customer)
                </button>
                <button
                  onClick={() => handlePrint('kitchen')}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-md text-xs font-semibold transition-colors"
                >
                  <Printer size={14} /> Print Slip (Kitchen)
                </button>
              </div>
              <button onClick={() => setSelectedOrder(null)} className="p-2 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 rounded-full">
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 flex flex-col md:flex-row gap-8">
              {/* Left Col - Details */}
              <div className="flex-1 space-y-6">
                <div>
                  <h3 className="text-sm font-bold text-neutral-400 uppercase tracking-wider mb-3">Customer Info</h3>
                  <div className="bg-neutral-50 dark:bg-neutral-900/50 rounded-xl p-4 space-y-3 border border-neutral-200 dark:border-neutral-700 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-900/40 flex items-center justify-center text-amber-700 dark:text-amber-500 font-bold">
                        {(selectedOrder.guestName || 'U')[0].toUpperCase()}
                      </div>
                      <div>
                        <div className="font-medium text-neutral-800 dark:text-neutral-200">{selectedOrder.guestName || 'User'}</div>
                        <div className="text-sm text-neutral-500 dark:text-neutral-400 flex items-center gap-1"><Phone size={14} /> {selectedOrder.phone}</div>
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-neutral-400 uppercase tracking-wider mb-3">Fulfillment</h3>
                  <div className="bg-neutral-50 dark:bg-neutral-900/50 rounded-xl p-4 space-y-3 border border-neutral-200 dark:border-neutral-700 transition-colors">
                    <div className="flex gap-3">
                      {selectedOrder.orderType === 'delivery' ? <Bike className="text-indigo-600 dark:text-indigo-400 shrink-0 mt-1" size={18} /> : <MapPin className="text-amber-600 dark:text-amber-500 shrink-0 mt-1" size={18} />}
                      <div>
                        <div className="font-medium text-neutral-800 dark:text-neutral-200">{selectedOrder.orderType === 'delivery' ? 'Delivery Order' : 'Pickup Order'}</div>
                        <div className="text-sm text-neutral-600 dark:text-neutral-400 mt-1 leading-relaxed">
                          {selectedOrder.orderType === 'delivery' ? (
                            <>
                              {selectedOrder.address}{selectedOrder.zone && `, ${selectedOrder.zone}`}
                              <div className="mt-2">
                                <a
                                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent((selectedOrder.address || '') + (selectedOrder.zone ? ' ' + selectedOrder.zone : ''))}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-400 text-xs font-semibold rounded-md border border-indigo-200 dark:border-indigo-800/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-colors"
                                >
                                  <MapPin size={14} /> View on Map
                                </a>
                              </div>
                            </>
                          ) : 'Store Location Pickup'}
                        </div>
                      </div>
                    </div>
                    {selectedOrder.notes && (
                      <div className="pt-3 border-t border-neutral-200 dark:border-neutral-700">
                        <div className="text-xs font-semibold text-neutral-400 uppercase mb-1">Notes</div>
                        <div className="text-sm text-neutral-700 dark:text-neutral-300 italic">"{selectedOrder.notes}"</div>
                      </div>
                    )}
                  </div>
                </div>

                {selectedOrder.cancelReason && (
                  <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-xl border border-red-200 dark:border-red-800/50 transition-colors">
                    <div className="text-xs font-semibold text-red-600 dark:text-red-400 uppercase mb-1">Cancellation Reason</div>
                    <div className="text-sm text-red-800 dark:text-red-300">{selectedOrder.cancelReason}</div>
                  </div>
                )}
              </div>

              {/* Right Col - Items */}
              <div className="md:w-72">
                <h3 className="text-sm font-bold text-neutral-400 uppercase tracking-wider mb-3 flex items-center gap-2"><PackageOpen size={16} /> Items</h3>
                <div className="bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-xl overflow-hidden divide-y divide-neutral-100 dark:divide-neutral-700 transition-colors">
                  {selectedOrder.items.map((item, i) => (
                    <div key={i} className="p-3 flex items-start gap-3">
                      <div className="bg-neutral-100 dark:bg-neutral-700 px-2 py-1 rounded text-xs font-bold text-neutral-600 dark:text-neutral-300">{item.qty}x</div>
                      <div className="flex-1">
                        <div className="text-sm font-medium text-neutral-800 dark:text-neutral-200">{item.name}</div>
                        <div className="text-xs text-neutral-500 dark:text-neutral-400">PKR {item.price.toLocaleString()}</div>
                      </div>
                    </div>
                  ))}
                  <div className="p-4 bg-neutral-50 dark:bg-neutral-900/50 transition-colors">
                    <div className="flex justify-between items-center text-sm mb-1">
                      <span className="text-neutral-500 dark:text-neutral-400">Subtotal</span>
                      <span className="font-medium dark:text-neutral-200">PKR {selectedOrder.subtotal.toLocaleString()}</span>
                    </div>
                    {selectedOrder.orderType === 'delivery' && (
                      <div className="flex justify-between items-center text-sm mb-1">
                        <span className="text-neutral-500 dark:text-neutral-400">Delivery Fee</span>
                        <span className="font-medium dark:text-neutral-200">PKR {(selectedOrder.deliveryFee || 0).toLocaleString()}</span>
                      </div>
                    )}
                    <div className="flex justify-between items-center text-lg font-bold text-neutral-800 dark:text-white mt-2 pt-2 border-t border-neutral-200 dark:border-neutral-700">
                      <span>Total</span>
                      <span>PKR {(selectedOrder.subtotal + (selectedOrder.deliveryFee || 0)).toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900/50 flex flex-wrap items-center justify-between gap-4 transition-colors">
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium text-neutral-500 dark:text-neutral-400">Status:</span>
                <select
                  value={selectedOrder.status}
                  onChange={(e) => {
                    if (e.target.value === 'cancelled') {
                      setCancelModalOrder(selectedOrder);
                    } else {
                      handleUpdateStatus(selectedOrder.id, e.target.value);
                    }
                  }}
                  className="px-3 py-2 bg-white dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-600 rounded-lg text-sm font-medium outline-none focus:ring-2 focus:ring-amber-500 text-neutral-800 dark:text-neutral-200"
                >
                  <option value="pending">Pending</option>
                  <option value="preparing">Preparing</option>
                  <option value="out_for_delivery">Out for Delivery</option>
                  <option value="delivered">Delivered</option>
                  <option value="cancelled">Cancelled</option>
                </select>

                {selectedOrder.status !== 'cancelled' && (
                  <button
                    onClick={() => setCancelModalOrder(selectedOrder)}
                    className="px-3 py-2 text-red-600 dark:text-red-400 font-medium rounded-lg hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors text-sm"
                  >
                    Cancel Order
                  </button>
                )}
              </div>
              <button
                onClick={() => handleDeleteOrder(selectedOrder.id)}
                className="px-4 py-2.5 text-neutral-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 font-medium rounded-lg transition-colors flex items-center gap-2 text-sm"
              >
                <Trash2 size={16} /> Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hidden Print Layout (80mm) */}
      {selectedOrder && (
        <div className="hidden print:block w-[80mm] m-0 p-0 text-black bg-white font-mono text-sm leading-snug">
          <div className="text-center font-bold text-xl mb-1">ShawarBQ</div>
          <div className="text-center text-sm mb-4">Beyond Basic Bite</div>

          <div className="text-center font-bold text-lg mb-4">
            {selectedOrder.orderType === 'delivery' ? 'DELIVERY' : 'PICKUP'} ORDER
          </div>

          <div className="flex justify-between mb-1">
            <span>Order:</span> <span className="font-bold">#{selectedOrder.orderCode}</span>
          </div>
          <div className="flex justify-between mb-1">
            <span>Date:</span> <span>{new Date(selectedOrder.createdAt?.seconds * 1000 || Date.now()).toLocaleString()}</span>
          </div>

          <div className="print-customer-only">
            <div className="flex justify-between mb-1">
              <span>Phone:</span> <span>{selectedOrder.phone}</span>
            </div>
            {selectedOrder.guestName && (
              <div className="flex justify-between mb-1">
                <span>Name:</span> <span>{selectedOrder.guestName}</span>
              </div>
            )}
            {selectedOrder.address && (
              <>
                <div className="border-t border-dashed border-black my-2"></div>
                <div className="font-bold">ADDRESS:</div>
                <div className="mt-1">{selectedOrder.address}</div>
                {selectedOrder.zone && <div className="mt-1 font-bold">Zone: {selectedOrder.zone}</div>}
              </>
            )}
          </div>

          <div className="border-t border-dashed border-black my-2"></div>
          <div className="flex justify-between font-bold mb-1">
            <span>Item</span>
            <span className="print-customer-only">Qty x Price</span>
            <span className="hidden print-kitchen-only">Qty</span>
          </div>
          <div className="border-t border-dashed border-black my-2"></div>

          {selectedOrder.items.map((item, i) => (
            <div key={i} className="flex justify-between mb-1">
              <span className="flex-1 pr-2">{item.name}</span>
              <span className="print-customer-only">{item.qty || item.quantity} x {item.price}</span>
              <span className="hidden print-kitchen-only">{item.qty || item.quantity}</span>
            </div>
          ))}

          <div className="print-customer-only">
            <div className="border-t border-dashed border-black my-2"></div>
            <div className="flex justify-between mb-1">
              <span>Subtotal:</span> <span>{selectedOrder.subtotal}</span>
            </div>
            {selectedOrder.deliveryFee && selectedOrder.deliveryFee > 0 ? (
              <div className="flex justify-between mb-1">
                <span>Delivery:</span> <span>{selectedOrder.deliveryFee}</span>
              </div>
            ) : null}
            <div className="flex justify-between font-bold text-lg mt-2">
              <span>TOTAL:</span>
              <span>PKR {selectedOrder.subtotal + (selectedOrder.deliveryFee || 0)}</span>
            </div>
          </div>

          {selectedOrder.notes && (
            <>
              <div className="border-t border-dashed border-black my-2"></div>
              <div className="font-bold">NOTES:</div>
              <div className="border border-black p-1 mt-1 text-base">{selectedOrder.notes}</div>
            </>
          )}

          <div className="text-center mt-6 mb-8 print-customer-only">Thank you!</div>
        </div>
      )}

    </div>
  );
}
