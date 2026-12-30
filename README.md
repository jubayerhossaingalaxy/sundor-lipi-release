# Sundor Lipi — Release

Release packages for **Sundor Lipi - Beautiful Bangla Fonts** (Microsoft Edge extension).

- Source: https://github.com/jubayerhossaindev/sundor-lipi
- CI mirror: https://github.com/jubayerhossaingalaxy/sundor-lipi-test
- Privacy policy: https://jubayerhossaingalaxy.github.io/sundor-lipi-test/privacy-policy.html

## CI/CD upload to Edge Add-ons

Workflow: `.github/workflows/release-edge.yml`
Manual run (workflow_dispatch) with a release tag downloads that release ZIP
and uploads it via the Microsoft Edge Add-ons Update REST API v1.1, then
submits for certification.

Required repository secrets:
- `EDGE_PRODUCT_ID`
- `EDGE_CLIENT_ID`
- `EDGE_API_KEY`

The first submission and listing metadata must be completed in Partner Center;
the API updates an existing product only.
