## Installation

### Prérequis

- [Langage] version X.X
- [Gestionnaire] version Y.Y

### Commandes

````bash
# Commandes pour installer les dépendances
 - npm i

#### **2. Exécution**
```markdown
## Exécution

### Exécuter le code refactoré
```bash
# Commande pour lancer votre code
 - npm run start

# Commande pour lancer tous les tests
 - npm run test

# Commande pour comparer les sorties

#### **3. Choix de Refactoring**

Expliquez vos **décisions principales** :

```markdown
## Choix de Refactoring

### Problèmes Identifiés dans le Legacy

1. **CRLF non strippé** : Les fichiers CSV Windows terminent chaque ligne par `\r\n`. Le split sur `\n` laisse un `\r` fantôme collé à la dernière colonne de chaque ligne.
   - Impact : `parts[5] === 'true'` échoue silencieusement (`'true\r' !== 'true'`), rendant tous les produits non taxables (tax = 0).
   - Impact : La comparaison `currency === 'USD'` échoue aussi, bloquant toute conversion de devise.

2. **God function** : La fonction `run()` faisait tout: lecture des CSV, parsing, calculs métier, formatage du rapport et écriture sur le disque en un seul bloc plus de 350 lignes.
   - Impact : Impossible à tester unitairement, difficile à lire, toute modification risque de casser un comportement non lié.

3. **Typage inexistant** : Tous les types étaient déclarés `any`, y compris `Customer`, `Order`, `Product`.
   - Impact : Aucune aide de l'IDE, les erreurs de structure (champ manquant, mauvais type) ne sont détectées qu'à l'exécution.

4. **Parsing dupliqué** : Le même pattern de lecture CSV était répété 5 fois avec de légères variations, sans abstraction commune.
   - Impact : Un bug corrigé à un endroit (ex: le `\r`) devait l'être dans chaque bloc séparément.

5. **Règles métier cachées** : Plusieurs comportements non documentés étaient noyés dans la logique principale: morning bonus, bonus weekend, plafond de remise, majoration ZONE3/ZONE4.
   - Impact : Impossible de savoir ce que le code est censé faire sans l'exécuter et l'observer.

### Solutions Apportées

1. **Strip du CRLF** : Ajout d'un `.map(l => l.replace(/\r$/, ''))` après chaque `.split('\n')` dans le parsing CSV.
   - Justification : Correction minimale et non invasive qui rétablit le comportement attendu (taxe et conversion devise) sans changer la logique.

2. **Extraction des parsers** : Déplacement de toute la logique de lecture CSV dans un fichier `parsers.ts` avec une fonction dédiée par entité (`parseCustomers`, `parseProducts`, `parseOrders`, etc.).
   - Justification : Chaque fonction est testable isolément, et une correction sur le parsing (ex: gestion d'un champ manquant) n'impacte qu'un seul endroit.

3. **Typage explicite** : Remplacement de tous les `any` par des interfaces dans un fichier `types.ts` partagé (`Customer`, `Product`, `Order`, `ShippingZone`, `Promotion`).
   - Justification : Le compilateur détecte les erreurs de structure à l'écriture plutôt qu'à l'exécution, et l'IDE peut proposer de l'autocomplétion sur les champs.

4. **Extraction des calculs métier** : Les blocs de calcul complexes (taxe, remises, frais de port) ont été extraits en fonctions nommées.
   - Justification : Une fonction nommée documente l'intention, peut être testée unitairement, et rend `run()` lisible comme un enchaînement d'étapes plutôt qu'un bloc monolithique.

5. **Golden master avant refacto** : Des tests de caractérisation ont été écrits sur le code legacy avant toute modification, capturant la sortie réelle du script comme référence.
   - Justification : Permet de refactoriser en confiance. Tout changement de comportement involontaire fait échouer les tests immédiatement, bugs documentés inclus.

### Architecture Choisie

Le code est organisé en couches à responsabilité unique, chaque fichier ayant un rôle précis.

**Modules créés**

- `models.ts` - Interfaces TypeScript. Aucune dépendance, importé par tous les autres modules.
- `parsers.ts` - Fonctions de lecture et parsing des CSV (`parseCustomers`, `parseProducts`, `parseOrders`, `parseShippingZones`, `parsePromotions`). Dépend uniquement de `models.ts`.
- `/services` - Dossier de fonctions de calcul métier. Dépend uniquement de `models.ts`.
- `orderReport.ts` - Fonction `run()` principale. Orchestre les parsers et les calculateurs, formate le rapport texte et exporte le JSON.

**Flux de données**

### Exemples Concrets

**Exemple 1 : [Nom du refactoring]**
- Problème : [code smell spécifique]
- Solution : [approche retenue]

**Exemple 2 : [Autre refactoring]**
- ...
````
