# Refonte RecyTech

La nouvelle page est déployée sur https://recytech.me depuis main. La branche de préparation est dev/rebranding.

Les styles, scripts et polices sont servis depuis le même domaine pour respecter la Content Security Policy existante. Les prix et stocks sont actualisés depuis l’API publique de la boutique. Les visuels et portraits actuels sont conservés.

Le bilan de 23 produits vendus est fourni par RecyTech, avec 10 ordinateurs, 6 vidéoprojecteurs, 4 écrans et 3 périphériques.

## Sauvegarde et restauration

La branche backup/before-rebranding-2026-12-13 conserve la version précédente du code. La sauvegarde complète est disponible en lancement manuel du workflow FTP Deployment avec l’option backup. Les publications courantes synchronisent uniquement les changements, sans retélécharger tout le site. Lorsqu’une sauvegarde est demandée, son échec arrête le déploiement.

L’archive chiffrée est conservée pendant 90 jours dans les artefacts du workflow FTP Deployment. La télécharger et la conserver avant expiration. Elle utilise le mot de passe FTP en vigueur au moment de la sauvegarde. Ne pas supprimer ce mot de passe avant d’avoir déchiffré ou rechiffré les sauvegardes concernées.

Pour restaurer les fichiers, télécharger l’artefact, puis exécuter la commande suivante. OpenSSL demande le mot de passe FTP de la sauvegarde.

```sh
openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -in recytech-before-deployment.tar.gz.enc -out site.tar.gz
tar -xzf site.tar.gz
```

Transférer le contenu du dossier site vers le même hébergement via FTPS vérifié. Pour restaurer seulement le code versionné, repartir de la branche de sauvegarde.
