import type {Metadata} from "next";
import "./globals.css";
import {I18nProvider} from "@/components/i18n";
export const metadata:Metadata={title:"GYM DNA — Training intelligence",description:"Discover patterns in your own Hevy training history.",icons:{icon:"/icon.svg"}};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body><I18nProvider>{children}</I18nProvider></body></html>;}
