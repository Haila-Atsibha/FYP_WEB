import { Inter, Outfit } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "../src/context/AuthContext";
import { ToastProvider } from "../src/context/ToastContext";
import { LanguageProvider } from "../src/context/LanguageContext";
import { ThemeProvider } from "../src/context/ThemeContext";
import Navbar from "../src/components/Navbar";
import ToastContainer from "../src/components/ToastContainer";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
  display: "swap",
});

export const metadata = {
  title: "QuickServe — Trusted Local Service Marketplace",
  description:
    "Discover verified service providers, compare services, schedule bookings, and communicate securely on QuickServe.",
  manifest: "/manifest.json",
  icons: {
    icon: "/icon.svg",
  },
};

export const viewport = {
  themeColor: "#0f2a43",
  width: "device-width",
  initialScale: 1,
};

const themeInitScript = `
(function () {
  try {
    var stored = localStorage.getItem("app-theme");
    var theme = stored === "light" || stored === "dark" ? stored : "light";
    var root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
      root.classList.remove("light");
    } else {
      root.classList.add("light");
      root.classList.remove("dark");
    }
  } catch (e) {}
})();
`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body
        className={`${inter.variable} ${outfit.variable} antialiased flex flex-col min-h-screen bg-background text-foreground`}
      >
        <LanguageProvider>
          <ThemeProvider>
            <AuthProvider>
              <ToastProvider>
                <Navbar />
                <main className="flex-1 flex flex-col relative z-0">{children}</main>
                <ToastContainer />
              </ToastProvider>
            </AuthProvider>
          </ThemeProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
