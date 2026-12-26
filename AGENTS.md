# Damee Libraries

- Check maintained alternatives, compatibility, license, dependencies and security before adding code or a dependency. Share a rule only when its inputs, outputs and failure semantics match.
- Keep dependencies one-way. Contracts accepts Zod as a peer. Core may import contracts. Keep credentials, persistence, transport, framework code and final authorization in the application.
- Make environment, locale and time zone explicit. Keep domain constants in their named modules. Avoid hidden global state, import side effects and speculative abstractions.
- Keep the public exports stable. Test both module formats, installed declarations and packed consumers. Document new APIs and breaking changes with a changeset. Claim only tested platform support.
- Treat every file, test, log, commit and artifact as public. Use synthetic data. Keep source comparisons, security findings, service details, personal information and deployment settings outside this repository. Review the complete reachable history before publication.
- Keep the existing rights statement until the owner selects a license. Check third-party terms for every redistributed file.
- Require a PR with green CI. Publish only through the manual main workflow to GitHub Packages after explicit owner approval. Compare the exact reviewed SHA and archive digests before granting the publication step access. Never rebuild in the write job or overwrite a version.
- Use read-only credentials for installation, limit their lifetime to that step and keep them out of source, images, logs and shipped code. Never publish application changes from this workspace.

- Keep the GitHub Packages scope explicit. Use only the workflow token for publishing. Check each package's Public visibility, linked repository, exact version and downloaded SHA256 before releasing its dependent.
- Protect main with strict core (22), core (24) and platforms checks. Keep package-release restricted to main, owner-only manual dispatch, exact source SHA and a separate confirmation. This policy requires no second human reviewer.
