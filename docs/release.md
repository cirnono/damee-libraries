# 0.1.0 release record

**Candidate only.** Public visibility, release run IDs, registry downloads and authenticated installation are pending. [Reviewed SHA256 digests](0.1.0.sha256) cover both tarballs. Use the approved main commit from the run details to identify the exact source revision.

## Manual publication

1. Check the repository and package namespace, rights, visibility, dependency audits, signed-off archive contents, and exact main CI results. Require a PR, up-to-date required checks, no force pushes and no deletion. Restrict the package-release environment to main.
2. The owner dispatches release.yml from main with package, exact version, reviewed full commit SHA and PUBLISH confirmation. Check the SHA against the current head. The verifier builds both archives once, validates the allowlist, runs the installed-consumer tests and compares SHA256 to the committed digest list before and after tests. Only the publication job has packages:write. It verifies the downloaded archives again, refuses an existing version and publishes the same bytes to https://npm.pkg.github.com.
3. Publish contracts first. Check GitHub Package settings and the linked repository. GitHub may assign private visibility on first publication. Confirm Public in the package settings, verify the Registry tarball SHA256 and test installation before dispatching core. Repeat all visibility and archive checks for core. A visibility change to Public is irreversible. See [GitHub Packages visibility](https://docs.github.com/en/packages/learn-github-packages/configuring-a-packages-access-control-and-visibility).
4. Use two empty projects with independent caches to test npm and pnpm against the registry. Test metadata and downloads with and without credentials, ESM, CommonJS, TypeScript declarations, dependencies and peer rejection. Record actual results only. Do not overwrite or automatically retry published versions.

## Dependency and rights review

The tarballs contain compiled project code, type declarations, package manifests, README and changelog only. Zod is a separately installed MIT-licensed peer. Core depends on contracts. The compiler and the test frameworks are development tools and are not bundled. See [Zod license](https://github.com/colinhacks/zod/blob/main/LICENSE) and [TypeScript license](https://github.com/microsoft/TypeScript/blob/main/LICENSE.txt). Distribution retains UNLICENSED pending an explicit licensing decision.
