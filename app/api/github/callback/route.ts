import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const error = searchParams.get("error");

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  if (error) {
    return NextResponse.redirect(
      `${baseUrl}/dashboard?error=github_auth_denied`
    );
  }

  if (!code || !state) {
    return NextResponse.redirect(
      `${baseUrl}/dashboard?error=github_auth_invalid`
    );
  }

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || user.id !== state) {
    return NextResponse.redirect(`${baseUrl}/auth/login?error=session_mismatch`);
  }

  // Exchange code for access token
  const tokenResponse = await fetch(
    "https://github.com/login/oauth/access_token",
    {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        client_id: process.env.GITHUB_CLIENT_ID,
        client_secret: process.env.GITHUB_CLIENT_SECRET,
        code,
        redirect_uri: `${baseUrl}/api/github/callback`,
      }),
    }
  );

  const tokenData = await tokenResponse.json();

  if (tokenData.error) {
    console.error("GitHub token exchange error:", tokenData);
    return NextResponse.redirect(
      `${baseUrl}/dashboard?error=github_token_error`
    );
  }

  // Store the token in the database
  const { error: upsertError } = await supabase.from("github_tokens").upsert(
    {
      user_id: user.id,
      access_token: tokenData.access_token,
      token_type: tokenData.token_type || "bearer",
      scope: tokenData.scope,
      updated_at: new Date().toISOString(),
    },
    {
      onConflict: "user_id",
    }
  );

  if (upsertError) {
    console.error("Error storing GitHub token:", upsertError);
    return NextResponse.redirect(
      `${baseUrl}/dashboard?error=github_storage_error`
    );
  }

  return NextResponse.redirect(`${baseUrl}/dashboard?github=connected`);
}
