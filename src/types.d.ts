// subset the octokit things we actually need
export namespace Github {
	export type Endpoints = import("@octokit/types").Endpoints;

	export type Response<K extends keyof Endpoints> = Endpoints[K]["response"]["data"];

	export type User = Response<"GET /user">;
	export type Contributors = Response<"GET /repos/{owner}/{repo}/contributors">;
	export type Contributor = Contributors[number];
}
