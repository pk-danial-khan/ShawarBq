const functions = require("firebase-functions");
const admin = require("firebase-admin");

admin.initializeApp();

exports.notifyNewOrder = functions.firestore
  .document("orders/{orderId}")
  .onCreate(async (snap) => {
    const order = snap.data();

    // Safely compute total, fallback to 0 if data is invalid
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
