const functions = require("firebase-functions");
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

// Securely create an order by validating prices from the database
exports.createOrder = functions.https.onCall(async (data, context) => {
  const { orderType, items, phone, notes, address, zone, deliveryFee, pushToken, guestName } = data;
  
  if (!items || !items.length) {
    throw new functions.https.HttpsError('invalid-argument', 'Cart is empty');
  }

  let calculatedSubtotal = 0;
  const validatedItems = [];

  // Fetch real prices from menuItems
  for (const item of items) {
    const itemDoc = await admin.firestore().collection("menuItems").doc(item.id).get();
    if (!itemDoc.exists) {
      throw new functions.https.HttpsError('not-found', `Item ${item.name} not found`);
    }
    const realItem = itemDoc.data();
    
    // Check if it's a weight-based item
    let realPrice = realItem.price;
    if (item.weight === '1kg' && realItem.priceKg) realPrice = realItem.priceKg;
    else if (item.weight === '0.5kg' && realItem.priceHalfKg) realPrice = realItem.priceHalfKg;

    calculatedSubtotal += realPrice * item.qty;
    validatedItems.push({
      id: item.id,
      name: item.name,
      qty: item.qty,
      price: realPrice,
      weight: item.weight || null
    });
  }

  if (calculatedSubtotal < 1000) {
    throw new functions.https.HttpsError('failed-precondition', 'Minimum order is PKR 1000');
  }

  const orderRef = admin.firestore().collection('orders').doc();
  const orderCode = orderRef.id.slice(-6).toUpperCase();

  const orderData = {
    userId: context.auth ? context.auth.uid : null,
    orderType,
    items: validatedItems,
    subtotal: calculatedSubtotal,
    deliveryFee: orderType === 'delivery' ? (deliveryFee || 0) : 0,
    phone: phone.trim(),
    notes: notes ? notes.trim() : '',
    status: 'pending',
    orderCode,
    pushToken: pushToken || null,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
    guestName: guestName ? guestName.trim() : '',
    guestPhone: phone.trim()
  };

  if (orderType === 'delivery') {
    orderData.address = address;
    orderData.zone = zone;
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
