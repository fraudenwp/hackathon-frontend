import type { Metadata } from "next";
import { Geist, Geist_Mono, Jost } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "src/auth/context/jwt/auth-provider";
import CustomThemeProvider from "../theme/theme-provider";
import { CONFIG } from "src/global-config";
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
        {/* <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3650790263562653"
     crossOrigin="anonymous"></script>
        <meta name="google-adsense-account" content="ca-pub-3650790263562653"></meta> */}
      <meta name="apple-mobile-web-app-title" content="resai" />
      <link rel="icon" type="image/png" href="/resai-logo-1.png" />
      <link rel="apple-touch-icon" href="/resai-logo-1.png" />
      <link rel="preconnect" href={process.env.NEXT_PUBLIC_HOST_API} />
      </head>
      <body className={`${geistSans.variable} ${geistMono.variable} ${jost.variable}`} suppressHydrationWarning>
        <AuthProvider>
          <CustomThemeProvider>
                {children}
            <Toaster
              position="top-right"
              richColors
              closeButton
              duration={4000}
            />
          </CustomThemeProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
