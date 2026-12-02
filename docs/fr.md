# Vandebron

Contrat d'électricité dynamique : tarifs horaires de votre contrat Vandebron.

## Installation

Dans Gladys, ouvrez **Intégrations**, puis la boutique des intégrations externes, cherchez **Vandebron** et cliquez sur **Installer**. Attendez le démarrage du conteneur.

## Configuration

Vandebron ne publie pas d'API ouverte. L'intégration lit le prix horaire du marché (day-ahead) sur l'API publique EnergyZero (sans compte ni clé, Pays-Bas uniquement) et calcule votre prix : `(prix du marché + marge + taxe énergie) × (1 + TVA)`. Dans l'onglet **Configuration**, saisissez la marge du fournisseur, la taxe énergie et la TVA de votre contrat (EUR/kWh hors TVA), le seuil de prix bas et l'intervalle de rafraîchissement. Le bouton **Tester le service de tarifs** vérifie la connexion. Vérifiez les montants avec votre contrat : ce sont des estimations, pas votre facture.

## Utilisation

L'appareil **Vandebron dynamic electricity** expose trois capteurs avec historique : prix actuel, prix de l'heure suivante et moyenne des 24 prochaines heures.

## Scènes et tableaux de bord

- Déclencheur **Prix sous le seuil** : se déclenche une fois quand le prix actuel passe sous votre seuil (variables `price` et `threshold`). Pratique pour lancer le lave-linge ou charger une voiture.
- Action **Lire un prix horaire** : renvoie le prix d'une prochaine heure et s'il est le moins cher des 24 prochaines heures.
- Action **Rafraîchir les tarifs** : relit les tarifs maintenant.
- Widget **Tarifs de l'électricité** : prix actuel et suivant, courbe sur 24 heures, heures les moins et plus chères (UTC), bouton de rafraîchissement.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-vandebron/issues).
