import type { Metadata } from "next";
import { Inter, Geist_Mono } from "next/font/google";
import { ThemeProvider } from "@/components/theme/theme-provider";
import { SoundProvider } from "@/components/sound/sound-provider";
import { PressFeedbackProvider } from "@/components/ui/press-feedback-provider";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const THEME_INIT_SCRIPT = `(function(){try{var k="workslop-theme";var t=localStorage.getItem(k);var d=t==="dark"||(t!=="light"&&window.matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d);}catch(e){}})();`;

export const metadata: Metadata = {
  title:
    "workslop · AI Job Search & Application Workspace for Students & Fresh Grads",
  description:
    "Discover relevant internships and entry-level roles, tailor your resume truthfully with AI, and track every application in one calm workspace.",
  icons: {
    icon: [{ url: "/workslop_newlogo.png", type: "image/png" }],
    apple: [{ url: "/workslop_newlogo.png", type: "image/png" }],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }}
        />
      </head>
      <body className="min-h-full flex flex-col selection:bg-[var(--accent-soft)] selection:text-[var(--ink-primary)]">
        <ThemeProvider>
          <SoundProvider>
            <PressFeedbackProvider />
            {children}
          </SoundProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
