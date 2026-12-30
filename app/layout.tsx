import type { Metadata, Viewport } from "next"; import "./globals.css";
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#173E35" };
export const metadata: Metadata = {
  title: { default: "CalmWords — Private Text Counseling", template: "%s | CalmWords" },
  description: "Connect with a professional counselor through private messages. No calls. No camera. Just your words, at your own pace."
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
