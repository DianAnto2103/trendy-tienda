import type { Metadata } from "next";

export const metadata: Metadata = {
  title: {
    default: "Panel de administrador",
    template: "%s | Admin Trendy",
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      {children}
    </div>
  );
}
