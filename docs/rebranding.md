# Refonte RecyTech

Branche de prévisualisation pour recytech.theserver.life. Le site de production reste sur main.

La page index.html est autonome, avec les styles, scripts, polices et images intégrés. Elle peut être servie directement par un hébergement statique. Les prix et disponibilités sont actualisés depuis l’API publique de la boutique. En cas d’indisponibilité de l’API, la sélection datée reste affichée.

La page de développement comporte une directive noindex, nofollow. Retirer cette directive seulement lors du passage en production.

Les 23 produits vendus sont calculés à partir de la liste fournie par RecyTech, avec 10 ordinateurs, 6 vidéoprojecteurs, 4 écrans et 3 périphériques. Les visuels générés et portraits actuels sont conservés à la demande de RecyTech.

Déployer index.html dans le dossier public_html du seul domaine recytech.theserver.life.
