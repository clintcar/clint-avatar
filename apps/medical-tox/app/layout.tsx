import Script from "next/script";
import "./globals.css";
import { Metadata } from "next";
import NavBar from "../src/components/NavBar";
import SiteFooter from "../src/components/SiteFooter";
export const metadata: Metadata={
 title:"Medical Toxicology Phone Simulation | CU Anschutz Office of Medical Education",
 description:"Two-stage Live AI Avatar medical toxicology telephone consultation: Dana 1 and Dana 2, with evidence-based 28-point assessments and downloadable reports."
};
export default function RootLayout({children}:Readonly<{children:React.ReactNode}>){
 return <html lang="en"><body className="min-h-screen bg-white text-chwe-ink font-sans flex flex-col">
  <a className="skip-link" href="#main">Skip to conversation</a><NavBar/>
  <main id="main" className="flex-1 bg-white">{children}</main><SiteFooter/>
  <Script src="https://www.googletagmanager.com/gtag/js?id=G-XH3R6KN28W" strategy="afterInteractive"/>
  <Script id="xr-medical-tox-analytics" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','G-XH3R6KN28W',{project_id:'medical-tox'});`}</Script>
 </body></html>;
}