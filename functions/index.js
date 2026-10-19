const functions = require("firebase-functions/v1");
const admin = require("firebase-admin");

admin.initializeApp();

exports.notifyNewOrder = functions.firestore
  .document("orders/{orderId}")
  .onCreate(async (snap) => {
    const order = snap.data();

    const subtotal = typeof order.subtotal === 'number' ? order.subtotal : 0;
    const deliveryFee = typeof order.deliveryFee === 'number' ? order.deliveryFee : 0;
    const total = subtotal + deliveryFee;

    const tokensDoc = await admin.firestore().doc("settings/adminTokens").get();
    if (!tokensDoc.exists) return;
    
    const tokens = tokensDoc.data().tokens || [];
    if (tokens.length > 0) {
      const message = {
        notification: {
          title: "New Order Received!",
          body: `Order #${order.orderCode || 'N/A'} - PKR ${total.toLocaleString()}`,
        },
        tokens: tokens,
      };
      
      try {
        await admin.messaging().sendEachForMulticast(message);
      } catch (error) {
        console.error("FCM Error:", error);
      }
    }
  });

// Normalise the weight option sent by clients ('1KG', 'HALF_KG', '1kg', '0.5kg', ...)
function normalizeWeight(weight) {
  const w = String(weight || '').toLowerCase().replace(/[\s_]/g, '');
  if (w === '1kg') return '1kg';
  if (w === 'halfkg' || w === '0.5kg' || w === '1/2kg' || w === '½kg') return 'half';
  return null;
}

const ZONE_FEES = {
  'Bahria Homes': 0,
  'Sector E / Violet': 60,
  'Sector D & C': 120,
  'Sector B & A': 180,
  'Outside Bahria Town': 250,
};

// Securely create an order by validating prices from the database
exports.createOrder = functions.https.onCall(async (data, context) => {
  const { orderType, items, phone, notes, address, zone, deliveryFee, pushToken, guestName } = data || {};

  if (!Array.isArray(items) || !items.length) {
    throw new functions.https.HttpsError('invalid-argument', 'Cart is empty');
  }
  if (orderType !== 'delivery' && orderType !== 'pickup') {
    throw new functions.https.HttpsError('invalid-argument', 'Invalid order type');
  }
  if (typeof phone !== 'string' || !phone.trim()) {
    throw new functions.https.HttpsError('invalid-argument', 'Phone number is required');
  }

  const db = admin.firestore();

  // Fetch real prices from menuItems (in parallel)
  const docs = await Promise.all(items.map(async (item) => {
    const id = item && typeof item.id === 'string' ? item.id : '';
    // Ids like "__x__" are reserved by Firestore and would throw on .doc()
    if (!id || id.includes('/') || /^__.*__$/.test(id)) return null;
    return db.collection('menuItems').doc(id).get();
  }));

  let calculatedSubtotal = 0;
  const validatedItems = [];

  items.forEach((item, idx) => {
    const itemDoc = docs[idx];
    if (!itemDoc || !itemDoc.exists) {
      throw new functions.https.HttpsError('not-found', `Item ${item && item.name} is no longer on the menu. Please remove it from your cart.`);
    }
    const realItem = itemDoc.data();
    const qty = Number(item.qty);
    if (!Number.isInteger(qty) || qty < 1 || qty > 100) {
      throw new functions.https.HttpsError('invalid-argument', `Invalid quantity for ${item.name}`);
    }

    let realPrice;
    const isWeightItem = typeof realItem.priceKg === 'number' || typeof realItem.priceHalfKg === 'number';
    if (isWeightItem) {
      const w = normalizeWeight(item.weight);
      if (w === '1kg') realPrice = realItem.priceKg;
      else if (w === 'half') realPrice = realItem.priceHalfKg;
      else {
        throw new functions.https.HttpsError('invalid-argument', `Please re-add ${item.name} to your cart and choose a weight.`);
      }
    } else {
      realPrice = realItem.price;
    }
    if (typeof realPrice !== 'number' || !isFinite(realPrice)) {
      throw new functions.https.HttpsError('failed-precondition', `Item ${item.name} has no valid price. Please contact the restaurant.`);
    }

    calculatedSubtotal += realPrice * qty;
    validatedItems.push({
      id: itemDoc.id,
      name: String(item.name || realItem.name || ''),
      qty,
      price: realPrice,
      weight: isWeightItem ? normalizeWeight(item.weight) : null,
    });
  });

  if (calculatedSubtotal < 1000) {
    throw new functions.https.HttpsError('failed-precondition', 'Minimum order is PKR 1000');
  }

  const orderRef = db.collection('orders').doc();
  const orderCode = orderRef.id.slice(-6).toUpperCase();

  let fee = 0;
  if (orderType === 'delivery') {
    // Prefer the server-side zone table; fall back to the client value for unknown zones.
    fee = Object.prototype.hasOwnProperty.call(ZONE_FEES, zone)
      ? ZONE_FEES[zone]
      : Math.min(Math.max(Number(deliveryFee) || 0, 0), 1000);
  }

  const orderData = {
    userId: context.auth ? context.auth.uid : null,
    orderType,
    items: validatedItems,
    subtotal: calculatedSubtotal,
    deliveryFee: fee,
    phone: phone.trim(),
    notes: typeof notes === 'string' ? notes.trim() : '',
    status: 'pending',
    orderCode,
    pushToken: typeof pushToken === 'string' ? pushToken : null,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    guestName: typeof guestName === 'string' ? guestName.trim() : '',
    guestPhone: phone.trim(),
  };

  if (orderType === 'delivery') {
    orderData.address = typeof address === 'string' ? address : '';
    orderData.zone = typeof zone === 'string' ? zone : '';
  }

  await orderRef.set(orderData);

  return { orderId: orderRef.id, orderCode };
});

// Securely track an order without exposing the entire orders collection
exports.trackOrder = functions.https.onCall(async (data, context) => {
  const { orderCode } = data;
  if (!orderCode) {
    throw new functions.https.HttpsError('invalid-argument', 'Order code is required');
  }

  const snapshot = await admin.firestore().collection('orders')
    .where('orderCode', '==', orderCode.trim().toUpperCase())
    .limit(1)
    .get();

  if (snapshot.empty) {
    throw new functions.https.HttpsError('not-found', 'Order not found');
  }

  const order = snapshot.docs[0].data();
  // Return only safe details to the client
  return {
    orderId: snapshot.docs[0].id,
    orderCode: order.orderCode,
    status: order.status,
    subtotal: order.subtotal,
    deliveryFee: order.deliveryFee,
    items: order.items,
    orderType: order.orderType,
    createdAt: order.createdAt,
    cancelReason: order.cancelReason || null
  };
});
