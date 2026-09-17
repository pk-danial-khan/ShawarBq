import { ScrollViewStyleReset } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />

        {/* Root style-reset for full-screen web apps */}
        <ScrollViewStyleReset />

        {/* Explicit Favicon Link to bypass Expo defaults */}
        <link rel="icon" type="image/png" href="/assets/app-favicon.png" />
        <link rel="apple-touch-icon" href="/assets/app-favicon.png" />

        {/* JSON-LD Structured Data for LocalBusiness and Restaurant */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': ['Restaurant', 'LocalBusiness'],
              name: 'ShawarBQ - Beyond Basic Bite',
              image: 'https://shawarbq.com/assets/icon.png',
              telephone: '0329-4015523',
              address: {
                '@type': 'PostalAddress',
                streetAddress: 'Plaza G5, Eiffel Tower Rd, Violet Block, Bahria Town',
                addressLocality: 'Lahore',
                postalCode: '53720',
                addressRegion: 'Punjab',
                addressCountry: 'Pakistan',
              },
              servesCuisine: ['Shawarma', 'Barbecue', 'Fast Food', 'Naan'],
              priceRange: '$$',
              url: 'https://shawarbq.com',
            }),
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
