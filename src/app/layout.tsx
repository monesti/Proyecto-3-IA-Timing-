import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Timing — organiza tu tiempo",
  description: "Planifica tu día, mide tu tiempo de foco y avanza con intención.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className="h-full antialiased"
      data-scroll-behavior="smooth"
    >
      <body className="min-h-full">{children}</body>
    </html>
  );
}
