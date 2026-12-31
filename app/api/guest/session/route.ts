import { NextResponse } from "next/server";
import { isGuest } from "@/lib/server";
export async function GET() { return NextResponse.json({ authenticated: await isGuest() }); }
