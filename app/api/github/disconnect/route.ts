import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function POST() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    // Delete tracked repos first (foreign key constraint)
    await supabase
      .from("tracked_repos")
      .delete()
      .eq("user_id", user.id)

    // Delete GitHub token
    await supabase
      .from("github_tokens")
      .delete()
      .eq("user_id", user.id)

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Disconnect GitHub error:", error)
    return NextResponse.json(
      { error: "Failed to disconnect GitHub" },
      { status: 500 }
    )
  }
}
