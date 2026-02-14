import type { Metadata } from "next";
import { Geist, Geist_Mono, Jost } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "src/auth/context/jwt/auth-provider";
import CustomThemeProvider from "../theme/theme-provider";
import { Toaster } from "sonner";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const jost = Jost({
  variable: "--font-jost",
  subsets: ["latin"],
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr" className="dark" suppressHydrationWarning>
      <head>
        <meta name="apple-mobile-web-app-title" content="resai" />
        <meta name="theme-color" content="#0a0a0f" />
        <link rel="icon" type="image/png" style={{ width: 40, height: 20 }} href="/resai-fav.png" />
        <link rel="apple-touch-icon" href="/ResAI.PNG" />
        <link rel="preconnect" href={process.env.NEXT_PUBLIC_HOST_API} />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${jost.variable}`}
        suppressHydrationWarning
      >
        <AuthProvider>
          <CustomThemeProvider>
            {children}
            <Toaster
              position="top-right"
              richColors
              closeButton
              duration={4000}
              theme="dark"
              toastOptions={{
                style: {
                  background: '#161622',
                  border: '1px solid rgba(148, 163, 184, 0.08)',
                  borderRadius: 12,
                  color: '#f1f5f9',
                },
              }}
            />
          </CustomThemeProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
