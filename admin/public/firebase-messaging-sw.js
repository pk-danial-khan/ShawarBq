importScripts('https://www.gstatic.com/firebasejs/10.8.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.8.0/firebase-messaging-compat.js');

// Firebase config is injected at build time via environment variables.
// For the service worker, these must be hardcoded since SW cannot access env vars.
// These are Firebase Web API keys which are designed to be public (client-side identifiers).
// Security is enforced by Firestore rules and Storage rules, not by hiding these keys.
// For additional protection, restrict the API key by HTTP referrer in the Google Cloud Console.
firebase.initializeApp({
  apiKey: "AIzaSyBtImf7finmNS86EEuOc0zaf3YzMQXf9ko",
  authDomain: "shawarbq-b2246.firebaseapp.com",
  projectId: "shawarbq-b2246",
  storageBucket: "shawarbq-b2246.firebasestorage.app",
  messagingSenderId: "228069069204",
  appId: "1:228069069204:web:12f325e12ef1104f63ff81"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  self.registration.showNotification(payload.notification.title, {
    body: payload.notification.body,
  });
});
