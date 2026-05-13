## Installation

### Prérequis

- [Langage] version X.X
- [Gestionnaire] version Y.Y

### Commandes

````bash
# Commandes pour installer les dépendances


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

2. **[Autre smell]** : [Description]
   - Impact : [...]

### Solutions Apportées

1. **[Amélioration 1]** : [Ce que vous avez fait]
   - Justification : [pourquoi ce choix]

2. **[Amélioration 2]** : [Ce que vous avez fait]
   - Justification : [...]

### Architecture Choisie

[Décrivez brièvement comment vous avez organisé votre code]
- Modules/packages créés
- Rôle de chaque module
- Flux de données

### Exemples Concrets

**Exemple 1 : [Nom du refactoring]**
- Problème : [code smell spécifique]
- Solution : [approche retenue]

**Exemple 2 : [Autre refactoring]**
- ...
````
