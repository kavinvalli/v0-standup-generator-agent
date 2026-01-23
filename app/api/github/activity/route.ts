import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

interface Commit {
  sha: string;
  message: string;
  date: string;
  url: string;
  repo: string;
}

interface PullRequest {
  number: number;
  title: string;
  state: string;
  createdAt: string;
  mergedAt: string | null;
  url: string;
  repo: string;
  body: string | null;
}

export async function GET(request: NextRequest) {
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

  // Get tracked repos
  const { data: trackedRepos } = await supabase
    .from("tracked_repos")
    .select("repo_full_name, repo_name, repo_owner")
    .eq("user_id", user.id);

  if (!trackedRepos || trackedRepos.length === 0) {
    return NextResponse.json({
      commits: [],
      pullRequests: [],
      message: "No tracked repositories",
    });
  }

  // Calculate the time range (last 24 hours or custom)
  const searchParams = request.nextUrl.searchParams;
  const since =
    searchParams.get("since") ||
    new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  // Get GitHub username
  const userResponse = await fetch("https://api.github.com/user", {
    headers: {
      Authorization: `Bearer ${tokenData.access_token}`,
      Accept: "application/vnd.github.v3+json",
    },
  });

  if (!userResponse.ok) {
    return NextResponse.json(
      { error: "Failed to fetch GitHub user" },
      { status: 500 }
    );
  }

  const githubUser = await userResponse.json();
  const username = githubUser.login;

  // Fetch commits and PRs for each tracked repo
  const commits: Commit[] = [];
  const pullRequests: PullRequest[] = [];

  await Promise.all(
    trackedRepos.map(async (repo) => {
      // Fetch commits
      const commitsResponse = await fetch(
        `https://api.github.com/repos/${repo.repo_full_name}/commits?author=${username}&since=${since}&per_page=50`,
        {
          headers: {
            Authorization: `Bearer ${tokenData.access_token}`,
            Accept: "application/vnd.github.v3+json",
          },
        }
      );

      if (commitsResponse.ok) {
        const repoCommits = await commitsResponse.json();
        commits.push(
          ...repoCommits.map(
            (c: {
              sha: string;
              commit: { message: string; author: { date: string } };
              html_url: string;
            }) => ({
              sha: c.sha,
              message: c.commit.message.split("\n")[0], // First line only
              date: c.commit.author.date,
              url: c.html_url,
              repo: repo.repo_name,
            })
          )
        );
      }

      // Fetch PRs
      const prsResponse = await fetch(
        `https://api.github.com/repos/${repo.repo_full_name}/pulls?state=all&sort=updated&direction=desc&per_page=20`,
        {
          headers: {
            Authorization: `Bearer ${tokenData.access_token}`,
            Accept: "application/vnd.github.v3+json",
          },
        }
      );

      if (prsResponse.ok) {
        const repoPRs = await prsResponse.json();
        const userPRs = repoPRs.filter(
          (pr: { user: { login: string }; created_at: string; merged_at: string | null }) =>
            pr.user.login === username &&
            (new Date(pr.created_at) >= new Date(since) ||
              (pr.merged_at && new Date(pr.merged_at) >= new Date(since)))
        );

        pullRequests.push(
          ...userPRs.map(
            (pr: {
              number: number;
              title: string;
              state: string;
              created_at: string;
              merged_at: string | null;
              html_url: string;
              body: string | null;
            }) => ({
              number: pr.number,
              title: pr.title,
              state: pr.state,
              createdAt: pr.created_at,
              mergedAt: pr.merged_at,
              url: pr.html_url,
              repo: repo.repo_name,
              body: pr.body,
            })
          )
        );
      }
    })
  );

  // Sort by date
  commits.sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );
  pullRequests.sort(
    (a, b) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  return NextResponse.json({
    commits,
    pullRequests,
    username,
  });
}
