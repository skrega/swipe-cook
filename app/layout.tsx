import type { Metadata } from "next";
import { CookProvider } from "@/lib/store";
import "./globals.css";

export const metadata: Metadata = {
  title: "Swipe & Cook",
  description:
    "Tinder для продуктов — свайпай ингредиенты и получай варианты блюд",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru">
      <body className="font-sans">
        <CookProvider>
          <div className="mx-auto flex min-h-dvh w-full max-w-lg flex-col px-4 pb-10 pt-6">
            <header className="mb-6 text-center">
              <p className="font-display text-3xl font-semibold tracking-tight text-[#2a1810] sm:text-4xl">
                Swipe & Cook
              </p>
              <p className="mt-1 text-sm text-[#5c3d2e]/75">
                свайпай продукты · собирай блюда
              </p>
            </header>
            <main className="flex flex-1 flex-col items-center">{children}</main>
          </div>
        </CookProvider>
      </body>
    </html>
  );
}
