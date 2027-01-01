# Graph Report - C:\Users\vivek\graphify-workspace\goldpathv1  (2027-01-01)

## Corpus Check
- Corpus is ~32,118 words - fits in a single context window. You may not need a graph.

## Summary
- 530 nodes · 822 edges · 25 communities
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 30 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_Predict Router|Predict Router]]
- [[_COMMUNITY_Map View|Map View]]
- [[_COMMUNITY_Vehicle Page (responder|Vehicle Page (responder/]]
- [[_COMMUNITY_Dependencies|Dependencies]]
- [[_COMMUNITY_Floating panel|Floating panel]]
- [[_COMMUNITY_Components|Components]]
- [[_COMMUNITY_Dynamic island|Dynamic island]]
- [[_COMMUNITY_Drawer|Drawer]]
- [[_COMMUNITY_Count Up|Count Up]]
- [[_COMMUNITY_Compiler Options|Compiler Options]]
- [[_COMMUNITY_Toast|Toast]]
- [[_COMMUNITY_Compiler Options - Tsconfig.node|Compiler Options - Tsconfig.node]]
- [[_COMMUNITY_Patient|Patient]]
- [[_COMMUNITY_Trip Sheet|Trip Sheet]]
- [[_COMMUNITY_Triage|Triage]]
- [[_COMMUNITY_Stepper|Stepper]]
- [[_COMMUNITY_Hospitals|Hospitals]]
- [[_COMMUNITY_Hold button|Hold button]]
- [[_COMMUNITY_Utils|Utils]]
- [[_COMMUNITY_Vercel|Vercel]]
- [[_COMMUNITY_Tsconfig|Tsconfig]]
- [[_COMMUNITY_Cache First|Cache First]]
- [[_COMMUNITY_Blur fade|Blur fade]]
- [[_COMMUNITY_Gold Path Favicon (Purple Lightning|Gold Path Favicon (Purple Lightning]]

## God Nodes (most connected - your core abstractions)
1. `compilerOptions` - 19 edges
2. `compilerOptions` - 15 edges
3. `Vehicle Page (responder/)` - 14 edges
4. `Prediction Service (goldenpath/)` - 13 edges
5. `WeatherStore` - 12 edges
6. `useDynamicIslandSize()` - 9 edges
7. `PredictionState` - 8 edges
8. `req()` - 8 edges
9. `buttonVariants` - 8 edges
10. `useFloatingPanel()` - 8 edges

## Surprising Connections (you probably didn't know these)
- `GoldenPath HTML Entry Page (index.html)` --references--> `GoldenPath`  [INFERRED]
  index.html → README.md
- `GoldenPath HTML Entry Page (index.html)` --conceptually_related_to--> `Vehicle Page (responder/)`  [INFERRED]
  index.html → README.md
- `Web App Manifest Link (manifest.webmanifest)` --references--> `Offline Mode`  [INFERRED]
  index.html → README.md
- `start()` --calls--> `createPredictRouter()`  [EXTRACTED]
  server.ts → server/predictRouter.ts
- `start()` --calls--> `createBackendRouter()`  [EXTRACTED]
  server.ts → server/weather.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **GoldenPath Service Architecture (vehicle page -> Caddy -> prediction/backend -> external data sources)** — goldpathv1_readme_vehicle_page, goldpathv1_readme_caddy, goldpathv1_readme_prediction_service, goldpathv1_readme_backend, goldpathv1_readme_bmtc_bus_positions, goldpathv1_readme_open_meteo, goldpathv1_readme_openstreetmap, goldpathv1_readme_hospitals_verified [EXTRACTED 1.00]
- **Hospital Selection Flow (patient needs -> closest ED vs best-equipped ranked by evidence)** — goldpathv1_readme_patient_keyword_rules, goldpathv1_readme_closest_emergency_department, goldpathv1_readme_best_equipped_hospital, goldpathv1_readme_evidence_ranking, goldpathv1_readme_hospital_list, goldpathv1_readme_hospital_verification [INFERRED 0.85]
- **Data Honesty and Labelled Degraded-Mode Fallbacks** — goldpathv1_readme_data_source_honesty, goldpathv1_readme_simulated_traffic, goldpathv1_readme_offline_mode, goldpathv1_readme_unshown_hospital_data, goldpathv1_readme_traffic_layer [INFERRED 0.75]
- **GoldPath Favicon Brand Mark (emblem + gradient glow + vector format)** — public_favicon, public_favicon_bolt_emblem, public_favicon_purple_glow_gradient, public_favicon_svg_vector_format [INFERRED 0.85]

## Communities (25 total, 0 thin omitted)

### Community 0 - "Predict Router"
Cohesion: 0.05
Nodes (55): buildBengaluruGraph(), congestionLevel(), CROSSING_CELLS, DEFAULT_KPH, FLOOD_PRONE, GraphEdge, GraphNode, hashUnit() (+47 more)

### Community 1 - "Map View"
Cohesion: 0.06
Nodes (45): BACKEND, FactStatus, Forecast, getForecast(), getHeatmap(), getHospital(), getHospitals(), getWeather() (+37 more)

### Community 2 - "Vehicle Page (responder/"
Cohesion: 0.08
Nodes (44): GoldenPath HTML Entry Page (index.html), main.tsx Entry Script (/src/main.tsx), React Root Mount (#root), Web App Manifest Link (manifest.webmanifest), Backend (backend/), docs/BACKEND.md, Best-Equipped Hospital Option, BMTC Bus Positions (unofficial API) (+36 more)

### Community 3 - "Dependencies"
Cohesion: 0.05
Nodes (38): dependencies, @base-ui/react, class-variance-authority, cn, express, @fontsource-variable/geist, @hugeicons/core-free-icons, @hugeicons/react (+30 more)

### Community 4 - "Floating panel"
Cohesion: 0.08
Nodes (27): FloatingPanelBody(), FloatingPanelBodyProps, FloatingPanelButtonProps, FloatingPanelCloseButton(), FloatingPanelCloseButtonProps, FloatingPanelContent(), FloatingPanelContentProps, FloatingPanelContext (+19 more)

### Community 5 - "Components"
Cohesion: 0.07
Nodes (26): aliases, components, hooks, lib, ui, utils, iconLibrary, menuAccent (+18 more)

### Community 6 - "Dynamic island"
Cohesion: 0.09
Nodes (23): Island(), BlobAction, BlobContext, BlobContextType, BlobStateType, calculateDimensions(), DynamicChildrenProps, DynamicContainer() (+15 more)

### Community 7 - "Drawer"
Cohesion: 0.09
Nodes (5): directionMap, DrawerContext, DrawerPosition, rtlDirectionMap, ScrollArea()

### Community 8 - "Count Up"
Cohesion: 0.11
Nodes (18): buildRoll(), clamp01(), Column, CountUp(), CountUpProps, Easing, EASINGS, getDecimalPlaces() (+10 more)

### Community 9 - "Compiler Options"
Cohesion: 0.09
Nodes (21): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+13 more)

### Community 10 - "Toast"
Cohesion: 0.13
Nodes (12): App(), anchoredToastManager, AnchoredToastProviderProps, getSwipeDirection(), SwipeDirection, TOAST_ICONS, ToastData, toastManager (+4 more)

### Community 11 - "Compiler Options - Tsconfig.node"
Cohesion: 0.12
Nodes (16): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+8 more)

### Community 12 - "Patient"
Cohesion: 0.17
Nodes (13): HospitalLabels, BADGE, LANGS, minutes(), Option(), Props, Recognition, SpeechResult (+5 more)

### Community 13 - "Trip Sheet"
Cohesion: 0.16
Nodes (11): Trip, Props, TripSheet(), useNow(), BorderBeam(), BorderBeamProps, Drawer(), DrawerPanel() (+3 more)

### Community 14 - "Triage"
Cohesion: 0.20
Nodes (12): ConditionKey, CONDITIONS, detect(), Detected, esc(), evidence, HINTS, pattern() (+4 more)

### Community 15 - "Stepper"
Cohesion: 0.19
Nodes (10): clamp(), readableOn(), size(), Step(), StepIndicatorProps, Stepper(), StepperProps, StepProps (+2 more)

### Community 16 - "Hospitals"
Cohesion: 0.21
Nodes (11): Fact, FactLine(), HospitalList(), HospitalPanel(), ListProps, minutes(), PanelProps, telHref() (+3 more)

### Community 17 - "Hold button"
Cohesion: 0.20
Nodes (9): EASE_OUT, HOLD_KEYS, HoldButton(), HoldButtonProps, holdButtonVariants, LABEL_TRANSITION, Phase, Variant (+1 more)

### Community 18 - "Utils"
Cohesion: 0.36
Nodes (5): Patient(), Button(), ButtonProps, buttonVariants, Spinner()

### Community 19 - "Vercel"
Cohesion: 0.29
Nodes (6): buildCommand, framework, headers, installCommand, outputDirectory, $schema

### Community 20 - "Tsconfig"
Cohesion: 0.33
Nodes (5): compilerOptions, paths, files, @/*, references

### Community 21 - "Cache First"
Cohesion: 0.50
Nodes (3): cacheFirst(), LAST, trim()

### Community 22 - "Blur fade"
Cohesion: 0.50
Nodes (4): BlurFade(), BlurFadeProps, getFilter(), MarginType

### Community 23 - "Gold Path Favicon (Purple Lightning"
Cohesion: 0.67
Nodes (4): GoldPath Favicon (Purple Lightning-Bolt Emblem), Stylized Lightning-Bolt / Zigzag Emblem, Purple-to-Blue Glow Gradient Aura, Scalable SVG Vector Icon (48x46 viewBox)

## Knowledge Gaps
- **220 isolated node(s):** `$schema`, `style`, `rsc`, `tsx`, `config` (+215 more)
  These have ≤1 connection - possible missing edges or undocumented components.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `useDynamicIslandSize()` connect `Dynamic island` to `Map View`?**
  _High betweenness centrality (0.005) - this node is a cross-community bridge._
- **Why does `Hospital` connect `Map View` to `Hospitals`, `Patient`, `Triage`?**
  _High betweenness centrality (0.004) - this node is a cross-community bridge._
- **Are the 4 inferred relationships involving `Vehicle Page (responder/)` (e.g. with `GoldenPath HTML Entry Page (index.html)` and `GoldenPath`) actually correct?**
  _`Vehicle Page (responder/)` has 4 INFERRED edges - model-reasoned connections that need verification._
- **Are the 2 inferred relationships involving `Prediction Service (goldenpath/)` (e.g. with `GoldenPath` and `Vehicle Page (responder/)`) actually correct?**
  _`Prediction Service (goldenpath/)` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `$schema`, `style`, `rsc` to the rest of the system?**
  _225 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Predict Router` be split into smaller, more focused modules?**
  _Cohesion score 0.05031645569620253 - nodes in this community are weakly interconnected._
- **Should `Map View` be split into smaller, more focused modules?**
  _Cohesion score 0.058469945355191254 - nodes in this community are weakly interconnected._