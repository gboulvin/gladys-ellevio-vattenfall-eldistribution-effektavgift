# Ellevio / Vattenfall Eldistribution (effektavgift)

Estime l'**effektavgift** suédois (tarif réseau à la puissance) du mois en cours. Les frais sont un prix par kW multiplié par la moyenne de vos plus hauts pics horaires du mois, un par jour. Certains opérateurs, comme Ellevio, comptent les heures de nuit (22 h-6 h) de moitié.

## Fonctionnement

Aucune API publique ne donne accès aux chiffres du gestionnaire de réseau : l'intégration calcule l'estimation elle-même, en local, à partir de la puissance de votre foyer. Alimentez-la avec l'action de scène **Enregistrer la puissance du foyer** (par exemple chaque minute, depuis la puissance de votre compteur) : elle moyenne les mesures par heure locale (heure de Stockholm), garde le plus haut pic de chaque jour et moyenne les plus hauts.

## Configuration

- **Tarif** : SEK par kW et par mois, d'après votre facture de réseau (la valeur par défaut n'est qu'un exemple).
- **Nombre de pics moyennés** : 3 chez Ellevio.
- **Pondération de nuit**, **début / fin de la nuit** : Ellevio compte 22 h-6 h à 0,5 ; mettez 1 pour ne rien pondérer.
- **Seuil d'alerte** : puissance horaire pondérée qui déclenche l'alerte.

L'intégration crée un appareil, **Effektavgift**, avec la puissance moyenne horaire, la moyenne des pics du mois et les frais estimés (SEK). Ces chiffres sont des estimations : votre facture fait foi.

## Scènes et tableaux de bord

- Actions : **Enregistrer la puissance du foyer** (sorties : moyenne horaire, moyenne des pics, frais) et **Obtenir l'estimation des frais**.
- Déclencheurs : **Seuil de puissance dépassé** (une fois par heure) et **Pic du mois en hausse**.
- Widget **Effektavgift** : moyenne des pics, frais estimés, plus hauts pics journaliers et bouton de rafraîchissement.
