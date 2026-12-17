# Security policy

Please report security problems privately, not in a public issue: open the repository's **Security** tab and choose **Report a vulnerability**. Describe the problem, how to reproduce it and the possible impact. You will get an answer as soon as possible. Fixes are published as a new release and described in its release notes.

Parlino's optional server stores accounts in a local SQLite database. When you host it yourself, run a release, update it regularly (including the Docker base images, see [Update to a new release](deploy/README.md#update-to-a-new-release)), run it behind HTTPS as described in [deploy/README.md](deploy/README.md) and back up the `data` volume.
