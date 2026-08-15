import { ScrollStyle } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        
        {/* Explicit Favicon Link to bypass Expo defaults */}
        <link rel="icon" type="image/png" href="/assets/app-favicon.png" />
        <link rel="apple-touch-icon" href="/assets/app-favicon.png" />

        <ScrollStyle />
      </head>
      <body>{children}</body>
    </html>
  );
}
