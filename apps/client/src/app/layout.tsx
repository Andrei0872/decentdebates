import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "@blueprintjs/core/lib/css/blueprint.css";
import "@/styles/globals.scss";
import { StoreProvider } from "./StoreProvider";
import { AuthHydrator } from "./AuthHydrator";
import { Toaster } from "@/components/ui/Toast/Toaster";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "Decent Debates",
  description: "A place for healthy debates.",
  icons: { icon: "/favicon.ico" },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={inter.variable}>
      <body>
        <div className="root">
          <Toaster>
            <StoreProvider>
              <AuthHydrator>{children}</AuthHydrator>
            </StoreProvider>
          </Toaster>
        </div>
      </body>
    </html>
  );
}
