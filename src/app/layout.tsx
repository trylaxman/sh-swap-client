import "./globals.css";

export const metadata = {
  title: "My App",
  description: "Next.js App Router + Tailwind + TS",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
