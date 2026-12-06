import type { Metadata, Viewport } from "next";
import { Provider } from "@/components/provider";
import { PwaProvider } from "@/components/pwa";
import { Shell } from "@/components/shell";
import { AccountProvider } from "@/components/account-provider";
import { GlassProvider } from "@/components/glass-provider";
import { GreetingsProvider } from "@/components/greetings-provider";
import { themeBootScript } from "@/lib/theme";
import { MotionRoot } from "@/components/motion-root";
import "./globals.css";
import "./dark-theme.css";
import "./dark-tweaks.css";
export const metadata: Metadata = {
  title: {
    default: "Luke · Små luker, store gleder",
    template: "%s · Luke",
  },
  description:
    "Lag en personlig adventskalender til noen du er glad i. 24 små øyeblikk med hilsener, bilder, quiz og opplevelser.",
  applicationName: "Luke",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Luke" },
  icons: {
    icon: [
      { url: "/icons/luke-favicon-v5.svg", type: "image/svg+xml" },
      { url: "/icons/luke-favicon-32-v5.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/luke-favicon-64-v5.png", sizes: "64x64", type: "image/png" },
      { url: "/icons/luke-192-v4.png", sizes: "192x192", type: "image/png" },
    ],
    apple: "/icons/luke-apple-touch-v5.png",
  },
  robots: { index: false, follow: false },
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f8f7f2",
  viewportFit: "cover",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="nb" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeBootScript }} /></head>
      <body>
        <MotionRoot />
        <PwaProvider>
          <AccountProvider>
            <GlassProvider>
              <Provider><GreetingsProvider><Shell>{children}</Shell></GreetingsProvider></Provider>
            </GlassProvider>
          </AccountProvider>
        </PwaProvider>
      </body>
    </html>
  );
}
