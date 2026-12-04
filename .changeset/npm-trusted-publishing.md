---
'@whereq/react': patch
---

Publish to npm through trusted publishing (OIDC).

The release pipeline no longer keeps an npm token. On every release the CI
runner proves its identity to npm with an OIDC token, npm exchanges it for a
short-lived publish token, and the publish is attributed to the workflow
rather than to a secret. The published package is unchanged.
