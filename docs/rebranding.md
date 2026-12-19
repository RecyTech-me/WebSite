# RecyTech website rebranding

The current website is deployed at https://recytech.me from main. The legacy-site branch preserves the website before the rebranding.

## Deployment

The FTP Deployment workflow publishes changes pushed to main. It can also be started manually. It runs document-publication checks, verifies the FTPS endpoint, and synchronizes changed files using certificate verification.

Styles, scripts and fonts are served from the same origin to comply with the existing Content Security Policy. Product prices and availability are refreshed from the public shop API. The current images and portraits are retained.

All code identifiers, comments and documentation use English. Website copy remains in French.

The 23 sold products were confirmed by RecyTech, including 10 computers, 6 projectors, 4 monitors and 3 peripherals.

## Existing backup

The legacy-site branch preserves the previous tracked source. A complete encrypted hosting backup was saved before the original deployment and downloaded to the workspace backups directory. Existing GitHub backup artifacts are retained for 90 days from creation. Automatic full-site backups are no longer part of deployment.

To decrypt an existing backup, use the FTP password that was active when it was created. OpenSSL prompts for the password.

```sh
openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -in recytech-before-deployment.tar.gz.enc -out site.tar.gz
tar -xzf site.tar.gz
```

Restore the files from the extracted site directory using verified FTPS. Keep the existing document access restrictions in place.
