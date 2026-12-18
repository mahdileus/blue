import "./globals.css";
import { Toaster } from "react-hot-toast";
import Providers from "./providers/providers";
import MobileBottomNav from "./components/module/footer/MobileBottomNav";
export const dynamic = "force-dynamic";

export const metadata = {
  title: "دیجی باربر",
  description: "مرجع تخصصی ناخن",
};

export default function RootLayout({ children }) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <body className="font-yekan-bakh">
        <Providers>
            <Toaster
              position="top-center"
              reverseOrder={false}
              toastOptions={{
                duration: 3000,
                style: {
                  background: 'var(--background)',
                  color: 'var(--color-text)',
                  fontFamily: 'var(--font-yekan-bakh)',
                },
                success: {
                  iconTheme: {
                    primary: '#10b981',
                    secondary: '#fff',
                  },
                },
                error: {
                  iconTheme: {
                    primary: '#ef4444',
                    secondary: '#fff',
                  },
                },
              }}
            />
            {children}
            <MobileBottomNav />
        </Providers>
      </body>
    </html>
  );
}
