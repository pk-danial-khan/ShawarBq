const functions = require("firebase-functions");
const admin = require("firebase-admin");

admin.initializeApp();

exports.notifyNewOrder = functions.firestore
  .document("orders/{orderId}")
  .onCreate(async (snap) => {
    const order = snap.data();
    const total = order.subtotal + (order.deliveryFee || 0);

    const tokensDoc = await admin.firestore().doc("settings/adminTokens").get();
    if (!tokensDoc.exists) return;
    
    const tokens = tokensDoc.data().tokens || [];
    if (tokens.length > 0) {
      const message = {
        notification: {
          title: "New Order Received!",
          body: `Order #${order.orderCode} - PKR ${total}`,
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
