import type { Metadata } from "next";
import { ThemeToggle } from "@/components/ThemeToggle";
import { CookProvider } from "@/lib/store";
import { ThemeProvider, themeInitScript } from "@/lib/theme";
import "./globals.css";

export const metadata: Metadata = {
  title: "Swipe & Cook",
  description:
    "Отметь продукты по категориям и получи варианты блюд из того, что есть",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="font-sans">
        <ThemeProvider>
          <CookProvider>
            <div className="mx-auto flex min-h-dvh w-full max-w-lg flex-col px-4 pb-10 pt-6">
              <header className="relative mb-6 text-center">
                <div className="absolute right-0 top-0">
                  <ThemeToggle />
                </div>
                <p className="font-display text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
                  Swipe & Cook
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  список или карточки · собирай блюда
                </p>
              </header>
              <main className="flex flex-1 flex-col items-center">{children}</main>
            </div>
          </CookProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
