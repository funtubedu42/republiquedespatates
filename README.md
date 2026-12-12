# République des Patates — Launcher Minecraft

Launcher Minecraft officiel (Microsoft) & crack (hors-ligne) regroupant tous les serveurs **République des Patates**, avec connexion directe au serveur, pop-up de vérification des mises à jour au démarrage, et gestion des actualités réservée à l'admin.

## Fonctionnalités
- **Comptes Officiels (Microsoft) & Crack (Hors-ligne)** avec aperçu du skin 3D.
- **Multi-serveurs au même endroit** : Vanilla / Paper / Spigot (serveurs à plugins), Fabric, Forge.
- **Connexion directe au serveur** : au clic sur **JOUER**, Minecraft se lance et se connecte automatiquement au serveur sélectionné (`--quickPlayMultiplayer` pour 1.20+ et `--server`/`--port` pour les versions antérieures).
- **Mises à jour automatiques (Pop-up au lancement)** via GitHub Releases (`electron-updater`).
- **Actualités & Serveurs gérés uniquement par l'Admin** via un panneau protégé par Token GitHub.

## Configuration GitHub (pour tes potes & les mises à jour)
1. Crée un dépôt GitHub public (ex: `republique-des-patates-launcher`).
2. Remplace `TON_PSEUDO_GITHUB` dans `package.json` (section `build.publish.owner`) et dans `launcher-data.json`.
3. Recompile l'exécutable avec :
   ```bash
   npm run build:exe
   ```
   Les fichiers générés se trouvent dans `dist-electron/` :
   - `RepubliqueDesPatates-Setup-1.0.0.exe` (installeur avec mises à jour auto)
   - `RepubliqueDesPatates-Portable-1.0.0.exe` (version portable sans installation)
4. Pour publier une mise à jour du launcher :
   - Incrémente `"version"` dans `package.json` (ex: `1.0.1`).
   - Lance `npm run build:exe`.
   - Crée une **Release** sur GitHub avec le tag `v1.0.1` et joins `RepubliqueDesPatates-Setup-1.0.1.exe`, `RepubliqueDesPatates-Setup-1.0.1.exe.blockmap` et `latest.yml`.

## Espace Admin (Actualités & Serveurs)
1. Clique sur l'icône **Bouclier** (en bas à gauche de la barre latérale).
2. Entre ton pseudo GitHub, le nom du dépôt et un **Personal Access Token (PAT)** GitHub ayant le droit `repo` (stocké chiffré sur ton PC uniquement — tes potes n'y ont pas accès).
3. Ajoute ou supprime des actualités et des serveurs, puis clique sur **Publier sur GitHub pour tous**.

