importScripts('https://www.gstatic.com/firebasejs/10.8.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.8.0/firebase-messaging-compat.js');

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
