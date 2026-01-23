import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const { yesterday, today, blockers, format } = await request.json()

    const { data, error } = await supabase
      .from("standups")
      .insert({
        user_id: user.id,
        yesterday,
        today,
        blockers,
        format,
      })
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ standup: data })
  } catch (error) {
    console.error("Save standup error:", error)
    return NextResponse.json(
      { error: "Failed to save standup" },
      { status: 500 }
    )
  }
}
