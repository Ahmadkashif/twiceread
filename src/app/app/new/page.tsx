import type { Metadata } from "next";
import { WriteSheet } from "@/client/write-sheet";
export const metadata: Metadata = { title: "New sheet" };
export default function Page() { return <><h1>New sheet, in English first</h1><WriteSheet /></>; }
