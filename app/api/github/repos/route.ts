import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Get GitHub token
  const { data: tokenData } = await supabase
    .from("github_tokens")
    .select("access_token")
    .eq("user_id", user.id)
    .single();

  if (!tokenData) {
    return NextResponse.json(
      { error: "GitHub not connected", code: "GITHUB_NOT_CONNECTED" },
      { status: 400 }
    );
  }

  // Fetch repositories from GitHub
  const reposResponse = await fetch(
    "https://api.github.com/user/repos?sort=pushed&per_page=100",
    {
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
        Accept: "application/vnd.github.v3+json",
      },
    }
  );

  if (!reposResponse.ok) {
    if (reposResponse.status === 401) {
      // Token is invalid, remove it
      await supabase.from("github_tokens").delete().eq("user_id", user.id);
      return NextResponse.json(
        { error: "GitHub token expired", code: "GITHUB_TOKEN_EXPIRED" },
        { status: 401 }
      );
    }
    return NextResponse.json(
      { error: "Failed to fetch repos" },
      { status: 500 }
    );
  }

  const repos = await reposResponse.json();

  // Get tracked repos
  const { data: trackedRepos } = await supabase
    .from("tracked_repos")
    .select("repo_full_name")
    .eq("user_id", user.id);

  const trackedSet = new Set(
    trackedRepos?.map((r) => r.repo_full_name) || []
  );

  const formattedRepos = repos.map(
    (repo: {
      id: number;
      full_name: string;
      name: string;
      owner: { login: string };
      private: boolean;
      pushed_at: string;
      description: string | null;
    }) => ({
      id: repo.id,
      fullName: repo.full_name,
      name: repo.name,
      owner: repo.owner.login,
      isPrivate: repo.private,
      pushedAt: repo.pushed_at,
      description: repo.description,
      isTracked: trackedSet.has(repo.full_name),
    })
  );

  return NextResponse.json({ repos: formattedRepos });
}
