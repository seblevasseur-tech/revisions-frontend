# Architecture Frontend — Angular 18 Mobile-First (CAPA Macif QCM)

> **Statut** : Architecture alignée sur la vision produit.
> **Principe absolu** : **application conçue prioritairement pour smartphone** (`360px–430px` en portrait), utilisable confortablement à une main, **sans compte et sans persistance** (tout l'état d'une session vit uniquement en mémoire Angular puis est oublié à la fin).

---

## 1. Découpage par Features (Architecture modulaire)

```text
src/app
├── core/
│   ├── config/                # API base URL (/api en prod via proxy server.mjs ou proxy.conf.json en dev)
│   └── services/              # QuizApiService (appels stateless vers /api/sections, /api/questions, /api/quiz)
├── shared/
│   └── components/            # Composants UI mobiles réutilisables (progress-bar, source-excerpt-card, difficulty-badge)
└── features/
    ├── sections/              # Écran d'accueil (/): liste des 6 sections (= 6 PDF) sous forme de cartes tactiles
    │   ├── domain/            # SectionSummary
    │   └── ui/                # SectionsListComponent
    └── quiz/                  # Parcours de révision (/quiz/:slug) — état 100 % éphémère en Signals
        ├── domain/            # QuizSession, QuizQuestion, AnswerChoice, ValidationResult, ScoreFeedback, SessionAnswerRecord
        └── ui/
            ├── quiz-runner/   # Question en cours, sélection des choix, validation, panneau correction + extrait PDF
            └── quiz-result/   # Écran de fin : score /20, verdict humoristique, revue éphémère des erreurs, relance
```

---

## 2. Parcours écrans & Règles UX Mobile-First

### 2.1 Écran d'accueil — Liste des sections (`/`)
- En-tête compact : titre **Révisions CAPA Macif**, sous-titre rapide (*« Sessions de 20 questions aléatoires — 100 % issues des supports PDF »*).
- Liste verticale de **6 cartes tactiles** (1 carte = 1 PDF) affichant :
  - Pastille / numéro de module + titre de la section ;
  - Sous-titre résumant les thèmes couverts ;
  - Badges compacts : nombre de questions dans la banque (ex. `95 questions`) + nombre de pages du PDF (`16 pages`) + `Session : 20 QCM`.
- **1 tap** sur une carte lance directement le tirage aléatoire d'une session de 20 questions (`/quiz/:slug`).

### 2.2 Écran de quiz — Question & Validation (`/quiz/:slug`)
- **Barre supérieure compacte** :
  - Bouton retour discret (`← Sections`, avec confirmation rapide si la session est en cours) ;
  - Nom court de la section + compteur **`Question 7 / 20`** ;
  - Fine barre de progression horizontale.
- **Zone question** :
  - Badges sobres : sous-thème du PDF + indicateur **« 1 réponse »** (`SINGLE_CHOICE`) ou **« Plusieurs réponses »** (`MULTIPLE_CHOICE`, accent visuel distinct pour ne pas rater la consigne).
  - Énoncé lisible (`16px–18px`, fort contraste, interligne généreux).
- **Choix multiples optimisés pour le pouce** :
  - Cartes-boutons pleine largeur (`min-height: 52px`, espacement `10px–12px`, zone tactile entière cliquable).
  - En `SINGLE_CHOICE` : sélectionner un autre choix remplace directement la sélection (radio tactile).
  - En `MULTIPLE_CHOICE` : tap pour cocher / décocher plusieurs choix (checkbox tactile).
- **Bouton d'action sticky en bas d'écran** :
  - Avant validation : bouton pleine largeur **`Valider`** (désactivé tant qu'aucun choix n'est sélectionné).
  - Après validation : bouton pleine largeur **`Question suivante →`** (ou **`Voir mon score →`** à la 20e question).
- **Feedback immédiat après clic sur `Valider`** :
  - Les choix se verrouillent et affichent l'état visuel :
    - ✅ **Vert** : bonne(s) réponse(s) attendue(s) ;
    - ❌ **Rouge** : mauvaise(s) réponse(s) sélectionnée(s) ;
    - Bannière courte : *« Bonne réponse ! »* ou *« Raté — voici la bonne réponse »*.
  - **Encart de justification sourcée** (défilable naturellement sur petit écran) :
    - **Explication** synthétique (+ encadré discret **⚠️ Piège** s'il y a un `trapNote`) ;
    - **Extrait du document** en bloc citation lisible ;
    - **Repère PDF bien visible** : badge **`📄 <Nom du PDF> — Page XX / YY`** + référence d'origine en pied de page (ex. `J3, diapos 75–78`) pour retrouver le détail complet en 2 secondes.

### 2.3 Écran de fin de session — Score humoristique
- **Carte principale** :
  - Note mise en valeur (**`16 / 20`** + pourcentage) ;
  - Badge thématique (ex. `🏆 Formule Protectrice`) ;
  - **Titre et message humoristiques** retournés par `/api/quiz/feedback`.
- **Revue éphémère de la session (optionnelle, en mémoire uniquement)** :
  - Accordéon compact *« Revoir mes erreurs (N) »* permettant de relire l'énoncé, la bonne réponse, l'extrait et la page PDF des questions ratées avant de quitter.
- **Actions finales** :
  - **`Relancer 20 nouvelles questions`** (nouveau tirage aléatoire sur la même section, remise à zéro complète) ;
  - **`Retour aux sections`** (efface toute trace en mémoire).

---

## 3. Règles techniques Angular 18 & Déploiement Railway

1. **Zéro stockage local** : ne rien écrire dans `localStorage`, `sessionStorage` ou cookies. Tout l'état de la session vit dans des `signal()` du composant `QuizRunnerComponent` et disparaît à la destruction du composant ou au rechargement.
2. **Proxy API unifié** :
   - **Développement local** : `proxy.conf.json` redirige `/api/*` vers `http://localhost:8080`.
   - **Production Railway** : `server.mjs` proxifie les requêtes `/api/*` vers `BACKEND_URL` (par défaut `https://revisions-backend-production.up.railway.app`), évitant tout problème de CORS ou d'URL codée en dur dans le bundle Angular.
3. **Accessibilité & confort mobile** :
   - Pas de zoom involontaire iOS (`font-size >= 16px`), contraste WCAG AA minimum.
   - Zéro dépendance lourde (pas d'Angular Material ni librairie de graphiques) pour un chargement quasi instantané sur réseau mobile 4G.
   - Standalone components, `@if` / `@for`, Signals (`signal`, `computed`), Lazy Loading des routes.
