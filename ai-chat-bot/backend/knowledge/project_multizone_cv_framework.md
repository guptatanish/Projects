# Enterprise AI Platform — Multizone Computer Vision Framework (cv-platform-ui / libs/cvf)

An enterprise visual pipeline builder, bidirectional schema adapter engine, deterministic spatial transformation suite, and real-time/historical execution output viewer housed within the libs/cvf domain library of the Enterprise AI Platform (cv-platform-ui) Nx monorepo and mounted at /computervision.

Engineered to enterprise corporate UI and code-quality standards for the V2 Multi-Zone ($N \times M$) Computer Vision Architecture, the framework empowers computer vision engineers and operational analysts to visually author, validate, execute, and audit multi-region video and image analytics workflows (up to 15 spatial zones × 5 CV capabilities) without manually crafting OpenCV/PyTorch backend JSON configurations.

## Table of Contents

Executive Overview & Core Architecture

System Data Flow & Repository Structure

Complete Feature Specification

Technology Stack & Dependencies

Prerequisites, Installation, Testing & Git Workflows

Configuration, API Contracts & Payload Schemas

Usage Guide, Code Examples & Coordinate Math Trace

Key Engineering Decisions & Production Resolutions

Known Limitations & Future Roadmap

## 1. Executive Overview & Core Architecture

### 1.1 The Engineering Problem Solved

Enterprise computer vision workflows combine media ingestion, spatial lens/frame preprocessing, deep-learning object detection, multi-object tracking, geometric Region-of-Interest (ROI) rules, visual overlays, and asynchronous telemetry streaming. Maintaining these pipelines across build-time authoring and runtime inspection introduces three critical challenges:

Complex $N \times M$ Spatial Orchestration: Upgrading single-zone video analytics to support multiple concurrent geometries (polygons, rectangles, directional lines, inclusion/exclusion masks, and inverse zones) paired with multiple CV actions (ALERT, COUNT, ANONYMISE) per zone requires strict state synchronization and graph dependency management.

Non-Commutative Spatial Coordinate Drift: Spatial operations (crop, resize, rotate, flip, fisheye) are mathematically non-commutative—rotating a frame before cropping extracts completely different pixels than cropping raw coordinates first and rotating the extracted patch. Misaligned operation ordering or CSS container transforms cause "floating zones," mirrored HUD text, and double-rotated offsets between configuration canvases, OpenCV inference, and output video players.

Hybrid Real-Time & Historical Audit Synchronization: Operators need frame-accurate bounding-box/zone overlays and safety alert bookmarks whether watching a live pipeline run over Server-Sent Events (SSE) or auditing a completed run from cached AWS S3 JSONL logs within a 10-day compliance window.

### 1.2 Architectural Pillars

Visual Pipeline Authoring (features/pipelines): Combines a React Flow (@xyflow/react) node graph editor, a Konva (react-konva) multi-zone vector drawing canvas, and a WebGL 1.0 + HTML5 2D Canvas headless keyframe baker (bakeImage()).

Modular Zustand State & Graph Lifecycle Engines (store/): Separates volatile node UI edits (CanvasUIStore), keyframe/transform memory (ReaderStore), catalog caching (TemplatesStore), and execution state (TestRunStore) from graph traversal (graphTraversalEngine.ts), backend hydration (hydrationEngine.ts), and destructive downstream state resets (wipeEngine.ts).

Bidirectional Schema Adapter Layer (adapters/): Decouples React UI state from Python backend contracts through unit-tested node adapters and a master graph compiler (pipelineExporter.ts $\rightarrow$ seq_data), enforcing canonical preprocessing order (crop → resize → rotate → flip → fisheye).

Synchronized Execution Viewer & Inverse SVG Projection (features/execution): Streams S3/SSE progress and frame-indexed JSONL telemetry (OutputStep.tsx), plays raw video completely flat without CSS matrix distortion (MediaOutputView.tsx), and projects processed-space geometries back onto raw video coordinates via exact reverse math (Un-Resize → Un-Flip → Un-Rotate → Un-Crop → Screen Scale in VideoOverlay.tsx).

## 2. System Data Flow & Repository Structure

### 2.1 End-to-End Spatial & Execution Pipeline Topology

```
┌───────────────────────────────────────────────────────────────────────────────────┐

│ 1. BUILD TIME: Media Ingestion & Interactive Preprocessing                        │

│    • InputConfigPanel + KeyframeModal: 10-frame filmstrip (3000ms timeout guard)  │

│      & S3 presigned keyframe upload -> ReaderStore                                │

│    • PreviewCanvas.getMouseCoords(): Inverse trig anchors cropRect [x, y, w, h]   │

│      strictly to RAW intrinsic frame (e.g., 1280x720 or 1920x1080)                │

│    • bakeImage(): WebGL 1.0 Fisheye pre-pass + 2D Canvas (Crop -> Resize ->       │

│      Rotate -> Flip) -> 0.95 JPEG processedKeyframeUrl for Zone & Detector nodes  │

└─────────────────────────────────────────┬─────────────────────────────────────────┘

                                          │

                                          ▼

┌───────────────────────────────────────────────────────────────────────────────────┐

│ 2. SERIALIZATION: Bidirectional Adapters & Graph Compiler (pipelineExporter.ts)   │

│    • imageProcessingInputAdapter enforces canonical tuple sequence:               │

│      1. ['crop', [x, y, w, h]]                                                    │

│      2. ['resize', [resW, resH]]  (axes swapped when rotation % 180 !== 0)        │

│      3. ['rotate', totalRotation]                                                 │

│      4. ['flip', 'hor' | 'ver' | 'both']                                          │

│      5. ['fisheye', { fisheye_wh, distortion, crop, rotate, horizontal, ... }]    │

│    • Compiles Detector, Tracker, Zones (BGRA + inner_points_xy), Events,          │

│      Overlays & Writers into master backend `seq_data` JSON                       │

└─────────────────────────────────────────┬─────────────────────────────────────────┘

                                          │

                                          ▼

┌───────────────────────────────────────────────────────────────────────────────────┐

│ 3. BACKEND EXECUTION: Python OpenCV / PyTorch Orchestrator + AWS S3 + SSE         │

│    • Compiles operations into `img_proc.pre` (converting crop xywh -> tlbr)       │

│    • Runs Crop -> Resize -> Rotate -> Flip + YOLOv8 & Tracker in Processed Space  │

│    • Emits presigned S3 video/images, 3s progress %, & JSONL FrameMetadata        │

└─────────────────────────────────────────┬─────────────────────────────────────────┘

                                          │

                                          ▼

┌───────────────────────────────────────────────────────────────────────────────────┐

│ 4. OUTPUT PREVIEW: Hybrid Telemetry Sync, Flat Video & Inverse SVG Projection     │

│    • OutputStep: Hydrates S3 JSONL or streams live SSE + fetchHistorical backfill │

│    • MediaOutputView: Renders raw video FLAT (flatAspectRatio, rAF sync loop,     │

│      [trimStart, trimEnd] clamping, & isMetadataSyncing playback locks)           │

│    • VideoOverlay.mapCoordinate(): Projects processed polygons & alerts back:     │

│      Un-Resize -> Un-Flip -> Un-Rotate -> Un-Crop -> Screen Scale + upright HUDs  │

└───────────────────────────────────────────────────────────────────────────────────┘

```
### 2.2 Monorepo & libs/cvf Directory Layout

```
cv-platform-ui/

├── apps/

│   └── studio/                                             # Host application mounting /computervision

├── libs/

│   ├── challenges/                                           # Challenges domain library

│   ├── cvp/                                                  # Computer Vision Platform library

│   ├── datasets/                                             # Datasets & shared catalog library

│   ├── shared-ui/                                            # Shared OIDC auth utilities, notifications & UI

│   └── cvf/                                                  # Multizone CV Pipeline Framework (V2)

│       ├── setupTests.ts                                     # CVF Vitest / RTL environment setup

│       └── src/lib/

│           ├── core/

│           │   └── api/

│           │       ├── api.ts                                # Services/Templates/Usecases, S3 cache & SSE helpers

│           │       └── apiClient.ts                          # Centralized HTTP client with Zod validation

│           ├── shared/

│           │   ├── index.ts                                  # Shared exports (useReaderStore)

│           │   └── ui/utils/

│           │       └── ActionableHeader.tsx                  # Header component with action icon slots

│           ├── features/

│           │   ├── datasets/

│           │   │   └── components/catalog/

│           │   │       ├── DataCatalogue.tsx                 # Dataset selection browser

│           │   │       └── DataCatalogue.spec.tsx

│           │   ├── media/

│           │   │   └── utils/

│           │   │       └── downloadUtils.ts                  # ZIP archive export (downloadFlowOutputZip)

│           │   ├── pipelines/

│           │   │   ├── types/

│           │   │   │   └── workflow.ts                       # Workflow status & schema types

│           │   │   ├── store/                                # Zustand stores & graph lifecycle engines

│           │   │   │   ├── CanvasUIStore.ts                  # Per-node volatile UI configuration state

│           │   │   │   ├── ComponentsStore.ts                # Available pipeline node catalog store

│           │   │   │   ├── PipelineStore.ts                  # Global pipeline metadata & run state

│           │   │   │   ├── PipelineActions.tsx               # Async pipeline save/validate/run actions

│           │   │   │   ├── hydrationEngine.ts                # Backend JSON -> Zustand store unpacker

│           │   │   │   ├── graphTraversalEngine.ts           # Upstream/downstream React Flow edge walker

│           │   │   │   └── wipeEngine.ts                     # Cascading reset engine for dependent nodes

│           │   │   └── components/

│           │   │       ├── adapters/                         # Bidirectional UI <-> Backend JSON (+ .spec.ts)

│           │   │       │   ├── pipelineExporter.ts           # Master seq_data graph compiler & JSON downloader

│           │   │       │   ├── inputConfigAdapter.ts

│           │   │       │   ├── imageProcessingInputAdapter.ts

│           │   │       │   ├── imageProcessingOutputAdapter.ts

│           │   │       │   ├── objectDetectorAdapter.ts

│           │   │       │   ├── objectTrackerAdapter.ts

│           │   │       │   ├── zoneAdapter.ts

│           │   │       │   ├── eventAnalysisAdapter.ts

│           │   │       │   ├── overlayAdapter.ts

│           │   │       │   └── outputConfigAdapter.ts

│           │   │       ├── flow-builder/                     # React Flow canvas & connection rules

│           │   │       │   ├── CustomReactFlow.tsx

│           │   │       │   ├── LegacyReactFlow.tsx

│           │   │       │   ├── RoiReactFlow.tsx

│           │   │       │   ├── CustomNode.tsx

│           │   │       │   ├── CustomNodeStyles.ts

│           │   │       │   ├── DummyProcessorNode.tsx

│           │   │       │   ├── ComponentMenu.tsx

│           │   │       │   ├── PipelineConnectionRules.ts

│           │   │       │   └── SettingsDialog.tsx

│           │   │       └── nodes/                            # Canvas cards (*Node) & side drawers (*Panel)

│           │   │           ├── registry/

│           │   │           │   └── NodeRegistry.tsx

│           │   │           ├── BaseNode/

│           │   │           │   └── BaseNode.tsx

│           │   │           ├── InputConfig/

│           │   │           │   ├── InputConfigNode.tsx

│           │   │           │   ├── InputConfigPanel.tsx

│           │   │           │   └── KeyframeModal.tsx         # 10-frame filmstrip & 3000ms timeout guard

│           │   │           ├── ImageProcessing/

│           │   │           │   ├── ImageProcessingNode.tsx

│           │   │           │   ├── ImageProcessingInputPanel.tsx

│           │   │           │   ├── ImageProcessingPanel.tsx

│           │   │           │   ├── TransformModal.tsx

│           │   │           │   ├── PreviewCanvas.tsx

│           │   │           │   ├── TransformSidebar.tsx

│           │   │           │   ├── FisheyeCanvas.tsx

│           │   │           │   └── TransformSharedUI.tsx

│           │   │           ├── ObjectDetector/

│           │   │           │   ├── ObjectDetectorNode.tsx

│           │   │           │   ├── ObjectDetectorPanel.tsx

│           │   │           │   ├── SelectObjectsTab.tsx

│           │   │           │   ├── AdvancedTab.tsx

│           │   │           │   ├── ImageProcessingTab.tsx

│           │   │           │   └── DrawFromPreview.tsx

│           │   │           ├── ObjectTracker/

│           │   │           │   ├── ObjectTrackerNode.tsx

│           │   │           │   └── ObjectTrackerPanel.tsx

│           │   │           ├── ZoneConfig/

│           │   │           │   ├── ZoneConfigNode.tsx

│           │   │           │   ├── ZoneConfigPanel.tsx

│           │   │           │   ├── ZoneCanvas.tsx

│           │   │           │   ├── ZoneProperties.tsx

│           │   │           │   ├── zone-types.ts

│           │   │           │   └── zone-utils.ts

│           │   │           ├── EventAnalysis/

│           │   │           │   ├── EventAnalysisNode.tsx

│           │   │           │   └── EventAnalysisPanel.tsx

│           │   │           ├── Overlay/

│           │   │           │   ├── OverlayNode.tsx

│           │   │           │   └── OverlayPanel.tsx

│           │   │           └── OutputConfig/

│           │   │               ├── OutputConfigNode.tsx

│           │   │               └── OutputConfigPanel.tsx

│           │   ├── execution/

│           │   │   ├── utils/

│           │   │   │   ├── outputUtils.ts                    # useCarouselNavigation & media helpers

│           │   │   │   └── responsiveUtils.ts                # useWindowWidth & 2K/4K RESPONSIVE_CONFIG

│           │   │   └── components/RunPipelineSteps/

│           │   │       ├── DataInputStep.tsx                 # data sensitivity compliance & strict file-type check

│           │   │       ├── OutputStep.tsx                    # SSE/S3 orchestrator, gap backfill & tabs

│           │   │       ├── MediaOutputView.tsx               # Flat raw video player & rAF sync loop

│           │   │       ├── MediaOutputPanel.tsx              # Zone search, event filter chips & bulk select

│           │   │       ├── VideoOverlay.tsx                  # Inverse mapCoordinate() SVG & alert layer

│           │   │       ├── DraggableZoneInfo.tsx             # Upright draggable centroid HUD cards

│           │   │       ├── TimelineControls.tsx              # Scrubber & #BB0023 safety alert bookmarks

│           │   │       ├── MetadataOutputView.tsx

│           │   │       ├── AnnotationsOutputView.tsx

│           │   │       └── AssociatedOutputDisplay.tsx

│           │   └── usecases/

│           │       ├── components/Usecases/

│           │       │   ├── ServicesHome.tsx                  # Catalog landing view

│           │       │   ├── RunPipelineDrawer.tsx             # Slide-out test run wizard & trim validator

│           │       │   └── RunHistory.tsx                    # 10-day retention table & ExpiringCell

│           │       └── store/

│           │           ├── ReaderStore.ts                    # Keyframe, raw media & baked image store

│           │           ├── TemplatesStore.ts                 # Services & pipeline templates state

│           │           └── TestRunStore.ts                   # Active/historical run config & output URLs

│           └── pages/

│               └── UsecaseDetailsView.tsx                    # Top-level Build, Run & Deploy tab router

├── Jenkinsfile                                               # Automated CI/CD pipeline

├── sonar-project-prod.properties                             # SonarQube static analysis & complexity gates

├── setupTests.ts                                             # Root workspace test setup

├── tsconfig.base.json

├── vite.lib.config.ts

└── vitest.config.base.ts

```

## 3. Complete Feature Specification

### 3.1 Visual React Flow Pipeline Canvas

Dual Canvas Modes & Topology Validation: Supports standard (LegacyReactFlow) and Region-of-Interest (RoiReactFlow) canvas orchestration inside CustomReactFlow.tsx, enforcing legal node-to-node edges via PipelineConnectionRules.ts.

Modular Node Architecture: BaseNode.tsx standardizes handles, status badges, and selection styling while NodeRegistry.tsx dynamically maps backend processor identifiers to canvas cards (*Node.tsx) and contextual configuration drawers (*Panel.tsx).

### 3.2 Media Ingestion & Deadlock-Safe Keyframe Extraction

Dual Ingestion Sources: Supports Local System uploads (images < 10 MB, videos < 100 MB across mp4, avi, mov, webm / imgs_ocv) and Data Catalogue (DataCatalogue.tsx) selection.

Interactive 10-Frame Filmstrip (KeyframeModal.tsx): Uses offscreen HTML5 <video> and <canvas> elements to generate a 10-thumbnail timeline strip (50% JPEG quality) and a high-resolution hero preview (80% JPEG quality) with 0.01s scrubbing precision, guarded by a 3000ms timeout and video.onerror listeners so unsupported codecs fail gracefully instead of hanging indefinitely.

Presigned AWS S3 Keyframe Persistence: Fetches presigned S3 upload credentials from /workflows/url/{usecaseId}.png?folder=keyframes using the user's OIDC Bearer token and uploads captured Base64 keyframes via FormData.

### 3.3 Interactive Image Preprocessing, WebGL Fisheye & Output Formatting

Raw-Anchored Interactive Transformation Modal (TransformModal, PreviewCanvas, TransformSidebar):

Drag-to-Crop: Crosshair selection with dim-out mask, CSS inset(...) preview, 5px minimum dimension guard, automatic resolution field updates, and inverse-trigonometric mouse mapping (getMouseCoords) that permanently anchors cropRect ([x, y, w, h]) to the raw intrinsic frame regardless of UI tool click order.

Rotation, Flipping & Sideways-Aware Resizing: ±90° step buttons, continuous rotation slider, independent flipH / flipV toggles, and Width/Height inputs that automatically swap bindings when cumulative rotation rests at 90°/270° (rotation % 180 !== 0) alongside an Aspect Ratio Lock (isLocked).

GPU WebGL 1.0 Fisheye Unwrapping (FisheyeCanvas.tsx): Real-time GLSL radial lens distortion correction (Distortion 0–100, Crop 0–100, Rotate 0–360°, Horizontal -100–100, Vertical -100–100) with automatic slider zeroing when disabled, plus a 300ms debounced Undo/Redo/Reset history stack.

Headless Baking & Input Frame Drop (ImageProcessingInputPanel.tsx): Executes an offscreen WebGL fisheye pre-pass (applyHeadlessFisheye) + 2D Canvas Crop → Resize → Rotate → Flip bake (0.95 JPEG published to ReaderStore.processedKeyframeUrl), Preview-vs-Original toggle, and Frame Drop throttling by Frames (0–30 FPS, mapping 0 to "-1") or Time Interval (0–1000s).

Post-Inference Output Formatting (ImageProcessingPanel.tsx, imageProcessingOutputAdapter.ts): Aspect-ratio-locked output resizing ([["resize", [width, height]]], defaulting to 1920×1080) and mutually exclusive output sampling via FPS (fps: "60", datadump_interval: "0") or Time Interval (UI seconds converted to millisecond strings in datadump_interval with fps: "0").

### 3.4 Multi-Zone ($N \times M$) Konva Editor & Spatial Action Binding (–150, 450, 500)

Interactive Konva Surface (ZoneCanvas.tsx, ZoneProperties.tsx): Supports drawing, vertex reshaping, zoom/pan navigation, undo/redo/reset history, and bidirectional Zone List highlighting across up to 15 spatial zones × 5 CV actions per node.

Four Spatial Primitives & Inverse/Exclusion Masks: Supports Rectangle (rect), Polygon (polygon), Directional Line (line with Bi-Directional or Uni-Directional AtoB / BtoA vector indicators), Inclusion/Exclusion Masks (inner_points_xy cutouts), and Inverse Zones (evaluating detections outside the polygon).

Live Node Previews & Color Normalization (ZoneConfigNode.tsx, zoneAdapter.ts): Renders live SVG ShapeOverlay previews directly inside the React Flow canvas node, converts between backend BGRA arrays and frontend #RRGGBB hex colors, normalizes sequential zone IDs, and strips PLACEHOLDER NAME defaults.

### 3.5 Detection, Reactive Tracking, Event Rules, Overlays & Writers (–340, 400–440, 510)

Object Detector (ObjectDetectorPanel.tsx, objectDetectorAdapter.ts): Tabbed interface (SelectObjectsTab, AdvancedTab, ImageProcessingTab, DrawFromPreview) configuring model endpoints (e.g., yolov8m-seg.pt, od_pt_ul), performance-ratio model lookups, confidence/IoU overlap thresholds, min/max object bounding boxes, detector-specific crops, and target class filters.

Reactive Object Tracker (ObjectTrackerPanel.tsx, objectTrackerAdapter.ts): Configures template_det_sw tracking, Kalman filter flags (use_kf), feature learning rates, and warmup frames while reactively syncing upstream Detector classes and automatically disqualifying tracking-dependent zone capabilities when disabled.

Event Analysis & Visual Overlays (EventAnalysisPanel.tsx, OverlayPanel.tsx): Binds per-zone alert, count, and anonymize rules (zas_appeared, zas_instantaneous, zas_crosseda2b) and groups visual overlay classes into backend categories (pedestrians, vehicles, heavy_vehicles, two_wheelers, or custom keys) with solid/dashed bounding boxes, segmentation masks, trajectory trails, and BGRA styling.

Output Writers & Master Exporter (OutputConfigPanel.tsx, pipelineExporter.ts): Maps image_folder, video, annotation, and events_metadata selections to img_ocv, vid_ocv, img_ant, and file_jsonl writer blocks, compiling the full graph into seq_data JSON (compilePipelineToJSON / downloadPipelineJSON).

### 3.6 Downstream Graph Integrity & State Engines

Smart Destructive Reset Protection (checkHasDownstreamData, wipeEngine.ts): Inspects downstream stores for concrete user-authored geometries (objects.length > 0, zones.length > 0, configs.length > 0, non-zero crops, or active fisheye unwrap) before allowing input media or spatial preprocessing updates—displaying a confirmation modal and cleanly purging invalidated downstream node states.

### 3.7 Execution Wizard, Dual SSE/S3 Telemetry, Flat Player & Inverse SVG Overlay (–210, 460–490)

Test Run Wizard & 10-Day Retention History (RunPipelineDrawer, DataInputStep, RunHistory): Enforces enterprise data compliance checks, strict upload file-type validation, validated [trim_start, trim_end] boundaries, ZIP result downloads (downloadFlowOutputZip), and a @tanstack/react-table run history view featuring ExpiringCell (automatically overriding 'Completed' status to 'Expired' when the 10-day countdown hits 0).

Unified Output Workspace (OutputStep.tsx): Routes across Media, Metadata (MetadataOutputView), and Annotations (AnnotationsOutputView) tabs, polls /percentage every 3s while active, hydrates completed runs from S3 (fetchAndCacheS3Metadata), and streams live runs via connectSSE—automatically backfilling missed frames via fetchHistorical upon initial connect or SSE reconnect.

Flat Video Player & Sync Guards (MediaOutputView.tsx): Streams presigned S3 video completely flat (zero CSS spatial transforms) using flatAspectRatio to prevent 0px height collapse, runs a frame-accurate requestAnimationFrame sync loop clamped to [trimStart, trimEnd], locks playback/scrubbing while isMetadataSyncing is true, keeps <Spinner dots/> non-blocking (pointer-events-none), renders live <ProgressBar/> updates, and falls back to multi-image carousels (useCarouselNavigation).

Inverse SVG Overlay, HUD Chips & Alert Scrubber (VideoOverlay, DraggableZoneInfo, TimelineControls, MediaOutputPanel):

Projects processed-space outer polygons, #9F4141B5 inner_points_xy exclusion masks, and #FF0000 Object Location alert circles onto flat raw video via Un-Resize → Un-Flip → Un-Rotate → Un-Crop → Screen Scale.

Anchors upright, draggable DraggableZoneInfo HUD telemetry cards to mapped polygon centroids (ALERT, COUNT, ANONYMISE totals).

Provides TimelineControl with #BB0023 clickable safety alert bookmark dots + Prev/Next event jumps, alongside MediaOutputPanel zone search, event filter chips (Alert (N), Anonymise (N), Count (N)), and All / Reset bulk toggles.

Scales seamlessly across standard (DEFAULT), 2K (min-[2560px]:), and 4K (min-[3840px]:) operator workstations (useWindowWidth + RESPONSIVE_CONFIG).

## 4. Technology Stack & Dependencies

| Category | Technology / Package | Architectural Role |
| --- | --- | --- |
| Core Framework | React 18.x, TypeScript, react-router-dom | Component architecture, custom hooks, strict static contracts & view routing |
| Monorepo & Bundler | Nx Workspace, Vite (@vitejs/plugin-react) | Modular library boundaries (apps/studio, libs/cvf, etc.) & fast ESM HMR on port 4200 |
| Design System & Styling | @enterprise/components-react, @enterprise/icons/react, @cv-platform/shared-ui, Tailwind CSS | Enterprise UI primitives (Modal, Tabs, Slider, Spinner, ProgressBar, NumericInput) & 2K/4K responsive styling |
| Graph & Canvas Engines | @xyflow/react (React Flow), konva, react-konva | Interactive node-based pipeline graph & multi-zone ROI vector drawing editor |
| Browser Graphics APIs | WebGL 1.0 (GLSL), HTML5 2D <canvas>, <svg> | GPU radial fisheye unwrapping, keyframe extraction/baking & live vector video overlays |
| Client State Management | Zustand | Modular stores (CanvasUIStore, PipelineStore, ComponentsStore, ReaderStore, TemplatesStore, TestRunStore, NotificationStore) |
| Server State & Tables | @tanstack/react-query, @tanstack/react-table, zod | Async API caching/mutations, headless RunHistory table & nullish-safe runtime schema validation |
| Auth, Streaming & Cloud | react-oidc-context, Browser EventSource, @microsoft/fetch-event-source, AWS S3 | OIDC Bearer JWT auth, live frame metadata SSE streaming & presigned S3 media/JSONL I/O |
| Testing & Quality Gates | vitest, @testing-library/react, @testing-library/user-event, JSDOM, ESLint, SonarQube, Jenkins | Unit/component spec suites, Cognitive Complexity ($\le 15$) enforcement & automated CI/CD |

## 5. Prerequisites, Installation, Testing & Git Workflows

### 5.1 System Prerequisites

Node.js: v18.18+ or v20.x LTS and npm v9+

Enterprise Access: Authenticated ~/.npmrc for internal @enterprise/* packages and Git access to [<internal-git-host>/cv-platform-ui.git](<internal-git-host>/cv-platform-ui.git)

Browser Capabilities: Chromium, Edge, or Firefox with WebGL 1.0 enabled (required for FisheyeCanvas and applyHeadlessFisheye)

AWS S3 CORS Policy: Buckets serving input keyframes and output videos must return Access-Control-Allow-Origin headers so <video crossOrigin="anonymous"> and <canvas> toDataURL() calls do not trigger tainted-canvas security errors.

### 5.2 Installation & Local Development

```
# 1. Clone the monorepo and enter the workspace

git clone <internal-git-host>/cv-platform-ui.git

cd cv-platform-ui

# 2. Checkout the MultiZone integration branch (verify exact capital 'Z' casing)

git checkout MultiZone

git pull origin MultiZone

# 3. Install workspace dependencies

npm install

# 4. Start the local Vite / Nx development server

npm run dev

# Or via Nx CLI:

npx nx serve studio

```

Open http://localhost:4200/computervision in your browser.

Troubleshooting Post-Merge Vite ENOENT Crashes: If merging origin/develop introduces new packages (e.g., @microsoft/fetch-event-source) and Vite fails during pre-bundling, stop the server (Ctrl + C), run npm install, and clear Vite's optimizer cache with npm run dev -- --force.

### 5.3 Unit Testing, Linting & Production Build

```
# Run the full CVF library unit test suite

npx nx test cvf

# Run individual adapter or component spec files via Vitest

npx vitest run libs/cvf/src/lib/features/pipelines/components/adapters/overlayAdapter.spec.ts

npx vitest run libs/cvf/src/lib/features/execution/components/RunPipelineSteps/VideoOverlay.spec.tsx

# Run ESLint static analysis on libs/cvf

npx nx lint cvf

# Build production bundle

npx nx build studio --configuration=production

```
### 5.4 Multi-Branch Cascade & Recovery Workflow

Because MultiZone serves as the integration base while develop receives continuous monorepo updates, synchronize branches in strict cascade order:

```
# 1. Cascade origin/develop -> MultiZone

git fetch origin

git checkout MultiZone

git pull origin MultiZone

git merge origin/develop

# If package.json and package-lock.json conflict:

# Resolve package.json manually first, then regenerate lockfile cleanly:

git checkout --ours package-lock.json

npm install

git add .

git commit -m "chore: resolve merge conflicts from develop"

git push origin MultiZone

# 2. Cascade MultiZone -> active feature branch

git checkout <feature-branch>

git pull origin <feature-branch> --rebase

git merge MultiZone

git push origin <feature-branch>

# Windows PowerShell safe commit undo (quotes prevent PowerShell '~' expansion errors):

git reset "HEAD~1"

```

## 6. Configuration, API Contracts & Payload Schemas

### 6.1 Environment Variables & Core Endpoints

```
# .env configuration consumed by libs/cvf/src/lib/core/api/api.ts

VITE_API_BASE_URL=https://<cvf-backend-host>/api

VITE_SSE_BASE_URL=https://<cvf-backend-host>/sse

```

| Endpoint / Route | Method | Purpose |
| --- | --- | --- |
| /services | GET | Loads available CV services (z.array(ServiceSchema).nullish().transform(...)) |
| /templates | GET | Loads pre-configured pipeline templates |
| /usecases | GET | Loads saved user usecases and workflow configurations |
| /workflows/url/{usecaseId}.png?folder=keyframes | GET $\rightarrow$ POST | Retrieves presigned S3 URL + fields (Bearer <oidc_token>), followed by FormData keyframe upload |
| /percentage & Historical / SSE Endpoints | GET / SSE | Polls 3s live run completion %, streams live frame JSONL (connectSSE), & backfills frame gaps (fetchHistorical) |

### 6.2 Module Operational Constants

| Constant | File | Value | Purpose |
| --- | --- | --- | --- |
| TIMEOUT_MS | KeyframeModal.tsx | 3000 (ms) | Aborts hung HTML5 <video> onloadeddata / onseeked promises on unsupported codecs |
| MAX_FPS | ImageProcessingInputPanel.tsx | 30 | Maximum allowed target FPS in input Frame Drop |
| MIN_INTERVAL / MAX_INTERVAL | ImageProcessingInputPanel.tsx | 0 / 1000 (s) | Validated time-interval throttling bounds |
| MIN_CROP_DIMENSION | PreviewCanvas.tsx | 5 (px) | Minimum drag width/height required to commit a crop |
| PERSPECTIVE_PX | PreviewCanvas.tsx | 1000 (px) | CSS 3D perspective depth for interactive transform previews |
| Retention Window | RunHistory.tsx (ExpiringCell) | 10 (days) | Overrides 'Completed' badge with 'Expired' once daysLeft === 0 |

### 6.3 Build-Time vs. Runtime Spatial Schemas (xywh vs. tlbr)

Build-Time Adapter Output (BackendImageProcessingConfig from imageProcessingInputAdapter.ts): Uses [x, y, w, h] for crop and enforces strict canonical tuple order (crop → resize → rotate → flip → fisheye):

```
{

  "enable": true,

  "fps": "-1",

  "delay_ms": "0",

  "operation": [

    ["crop", [591, 2, 689, 378]],

    ["resize", [689, 378]],

    ["rotate", 180],

    ["flip", "ver"]

  ],

  "intrinsicWidth": 1280,

  "intrinsicHeight": 720

}

```

Runtime Execution Config (img_proc.pre & RuntimeTransforms): During execution, the backend compiles crop [x, y, w, h] into tlbr [x1, y1, x2, y2]:

```
{

  "img_proc": {

    "pre": [

      { "type": "ipt_crop", "mode": "", "enable": true, "args": { "tlbr": [591, 2, 1280, 380] } },

      { "type": "ipt_warp", "mode": "iwm_resize", "enable": true, "args": { "wh": [689, 378] } },

      { "type": "ipt_warp", "mode": "iwm_rotate", "enable": true, "args": { "angle": 180 } },

      { "type": "ipt_warp", "mode": "iwm_flip", "enable": true, "args": { "axis": "ifm_ver" } }

    ],

    "post": []

  }

}

```

## 7. Usage Guide, Code Examples & Coordinate Math Trace

### 7.1 End-to-End Operator UI Workflow

Ingest Media & Capture Keyframe: Open a usecase in UsecaseDetailsView $\rightarrow$ Build tab $\rightarrow$ select InputConfigNode. Upload an image (< 10 MB) or H.264 MP4 (< 100 MB), scrub KeyframeModal to capture a reference frame, and click Update to persist the keyframe to S3.

Preprocess Frame (Optional): Open ImageProcessingNode (Input) $\rightarrow$ click Transform Image (TransformModal). Apply Crop, Rotate, Flip, Resize, or Unwrap Image (Fisheye) in any click order $\rightarrow$ Save $\rightarrow$ configure Frame Drop if needed $\rightarrow$ Update (confirming downstream reset if zones/detectors already exist).

Configure Detection, Tracking & Multi-Zone Rules: Select model & classes in ObjectDetectorNode, enable ObjectTrackerNode for cross-frame ID persistence, draw up to 15 Polygon/Rectangle/Line/Mask/Inverse zones on the baked keyframe in ZoneConfigNode, bind ALERT / COUNT / ANONYMISE triggers in EventAnalysisNode, toggle visual styles in OverlayNode, and select output formats in ImageProcessingOutput & OutputConfigNode.

Execute & Audit Output: Open RunPipelineDrawer, verify data sensitivity compliance and trim bounds in DataInputStep, start the run, and inspect live/completed outputs in OutputStep:

Filter active zones in MediaOutputPanel via search or Alert (N) / Anonymise (N) / Count (N) chips.

Once isMetadataSyncing clears <Spinner dots/>, scrub TimelineControl, click #BB0023 alert dots or Prev/Next buttons to jump directly to safety incidents, and reposition upright DraggableZoneInfo HUD cards anywhere over the video.

### 7.2 Programmatic Adapter & Pipeline Export Usage

```
import {

  transformImageProcessingInputToBackend,

  transformImageProcessingInputToFrontend,

} from './adapters/imageProcessingInputAdapter';

import { compilePipelineToJSON, downloadPipelineJSON } from './adapters/pipelineExporter';

import { useCanvasUIStore } from '../../store/CanvasUIStore';

// 1. Serialize UI preprocessing state -> Canonical Backend Tuple Array

const backendPreproc = transformImageProcessingInputToBackend(panelConfig, existingConfig);

// 2. Hydrate saved Backend JSON -> Frontend PanelConfig

const hydratedPanel = transformImageProcessingInputToFrontend(backendPreproc);

// 3. Compile or download complete CanvasUIStore graph into backend seq_data JSON

const storeState = useCanvasUIStore.getState();

const seqPayload = compilePipelineToJSON(storeState, 'pipeline-123');

downloadPipelineJSON(storeState, 'cvf-pipeline-config.json', 'pipeline-123');

```
### 7.3 Rendering Flat MediaOutputView with Inverse Overlay Props

```
<MediaOutputView

  showVideoFlag={true}

  videoOutputUrl={presignedVideoUrl}

  urls={carouselUrls}

  fps={30}

  trimStart={0}

  trimEnd={10}

  refVidWidth={1280}

  refVidHeight={720}

  percentage={runProgressPct}

  isMetadataSyncing={isSyncing}

  metadataBuffer={metadataBufferRef}

  staticZones={staticZonesMap}

  selectedZones={[1, 2]}

  zoneColors={zoneColorMap}

  alertTimes={[1.4, 4.8, 7.2]}

  transforms={{

    crop: [100, 100, 500, 300], // tlbr: x1=100, y1=100, x2=500, y2=300 (w=400, h=200)

    resize: [200, 400],         // Sideways-swapped dimensions for 90 deg rotation

    rotate: 90,

    flipX: true,

    flipY: false,

  }}

/>

```
### 7.4 Worked Mathematical Trace (VideoOverlay.mapCoordinate)

Given a 1280×720 raw video with crop (tlbr: [100, 100, 500, 300] $\rightarrow$ rawCropX = 100, rawCropY = 100, cropW = 400, cropH = 200), rotate: 90° CW (rotCropW = 200, rotCropH = 400), flipX: true, and a processed-space point (bx = 50, by = 50):

Un-Resize (1:1): cx = 50, cy = 50

Un-Flip (flipX): cx = rotCropW - cx = 200 - 50 = 150, cy = 50

Un-Rotate (90° CW $\rightarrow$ unRx = cy, unRy = cropH - cx): unRx = 50, unRy = 200 - 150 = 50

Un-Crop (+ rawCropX, + rawCropY): cx = 50 + 100 = 150, cy = 50 + 100 = 150 in raw 1280×720 coordinates, then projected to screen pixels via (cx / 1280 * activeWidth, cy / 720 * activeHeight).

## 8. Key Engineering Decisions & Production Resolutions

### 8.1 Raw-Space Crop Invariance & Canonical Backend Ordering

Decision: PreviewCanvas.getMouseCoords applies -combinedRotation and inverse flip/stretch factors to viewport mouse coordinates so cropRect is permanently stored in raw intrinsic image coordinates. To match bakeImage()—which extracts (cropX, cropY, cropW, cropH) from the raw source frame before rotating/flipping—transformImageProcessingInputToBackend enforces crop → resize → rotate → flip → fisheye rather than rotate → flip → crop → resize.

Impact: Eliminated the discrepancy where OpenCV cropped rotated frames (capturing empty sky instead of targets) and displaced burned-in OSD polygons relative to detections.

### 8.2 Flat Video Playback vs. CSS Container Double-Transforms & 0px Height Collapse

Decision: Stripped all CSS rotate()/scale() transforms from <video> inside MediaOutputView.tsx and moved 100% of inverse spatial projection into VideoOverlay.mapCoordinate(). Simultaneously replaced aspectRatio: 'auto' on <button ref={containerRef}> with dynamic flatAspectRatio (videoDimensions.width / videoDimensions.height defaulting to '16 / 9').

Impact: Prevented raw crop offsets from being rotated twice by CSS, kept DraggableZoneInfo HUD text upright instead of mirrored upside-down on 180°/flip configs, and prevented absolute inset-0 video/SVG children from collapsing the player container to 0px height.

### 8.3 Modulo 360° Normalization & Sideways Resize Axis-Swap Detection

Decision: Normalized incoming rotation angles via const angle = ((rawAngle % 360) + 360) % 360; so 360° and negative angles resolve cleanly to [0, 90, 180, 270) instead of bypassing explicit array checks, and added sideways axis-swap comparison (Math.abs(cropW - resize[1]) < Math.abs(cropW - resize[0])) when 90°/270° rotations invert backend wh resize dimensions.

Impact: Resolved 360° coordinate drift and prevented ~2.1x polygon stretching on sideways-rotated crops.

### 8.4 Handler-Map Refactoring for SonarQube Cognitive Complexity ($\le 15$) & Vitest Standards

Decision: Refactored parseBackendOperations in imageProcessingInputAdapter.ts from a nested conditional chain (Cognitive Complexity 36) into a flat ParsedOperations state object mutated by a typed handlers: Record<string, (params: unknown) => void> lookup map (crop, resize, flip, rotate, fisheye). Standardized 11 Vitest spec files to assert array sizes with .toHaveLength(N) and removed redundant act() wrappers around fireEvent.loadedMetadata.

Impact: Passed strict SonarQube production quality gates while keeping adapter hydration readable, extensible, and lossless.

### 8.5 Zero-Gap SSE Live Stream Backfilling & $O(1)$ Trim-Relative Frame Indexing

Decision: When OutputStep.tsx connects to connectSSE on a running workflow, it compares lastAbsoluteFrameRef against firstLiveFrameNumber and invokes fetchHistorical to backfill missed initial or reconnect frames. Incoming absolute frame numbers are stored at Math.floor(absoluteFrameNum - trimStart * currentBatchFps) inside metadataBuffer (Map<number, FrameMetadata>).

Impact: Eliminates telemetry dropouts during live SSE reconnects and enables $O(1)$ per-frame metadata lookups inside MediaOutputView's requestAnimationFrame loop.

### 8.6 Empty-Database Zod Resilience, Mutually Exclusive Sampling & 3000ms Keyframe Guards

Decision: Wrapped top-level list schemas in api.ts with .nullish().transform((val) => val ?? []), enforced mutually exclusive fps vs. datadump_interval serialization (with positive-integer Number.isNaN guards on resize tuples) in imageProcessingOutputAdapter.ts, and wrapped KeyframeModal HTML5 <video> readiness/seek promises in a 3000ms timeout + video.onerror handler.

Impact: Unblocked local development against empty databases (ZodError: expected array, received undefined), prevented NaN or conflicting sampling directives from reaching Python writers, and eliminated infinite "Extracting frames..." UI deadlocks on unsupported video codecs.

## 9. Known Limitations & Future Roadmap

Client-Side Browser Codec Ceiling (KeyframeModal.tsx):

Limitation: Native HTML5 <video> decoding does not support H.265/HEVC, Apple ProRes, 10-bit H.264, or AV1 across all enterprise browsers, and client-side WebAssembly (@ffmpeg/ffmpeg) incurs high RAM/CPU overhead on multi-gigabyte 4K videos.

Roadmap: Adopt an "Upload First, Extract Later" backend FFmpeg endpoint (GET /workflows/keyframe?s3_path=...) or S3-triggered Lambda thumbnail generator.

Non-Linear Fisheye, Continuous Angles & Asymmetric Letterbox Inversion (VideoOverlay.tsx):

Limitation: VideoOverlay.mapCoordinate currently inverts affine transformations (resize, flip, 90°-step rotate, crop) assuming stretch resizing, whereas applyHeadlessFisheye applies non-linear GPU radial warping ($f = 1.0 + u_k \cdot r^2$) and PreviewCanvas allows continuous slider angles; dynamic detections clamped to 0 at crop edges also map to rawCropX/rawCropY.

Roadmap: Forward fisheye parameters into transforms for Newton-Raphson radial root-finding, generalize Step 3 of mapCoordinate to continuous 2D rotation matrices, and subtract (padX, padY) offsets if backend iwm_resize applies aspect-preserving letterboxing.

Ordered img_proc.pre Array Reverse Iteration (OutputStep.tsx $\rightarrow$ VideoOverlay.tsx):

Limitation: extractTransforms() in OutputStep.tsx flattens img_proc.pre and img_proc.post into a single TransformState summary object, which works seamlessly for canonical crop → resize → rotate → flip pipelines but loses arbitrary custom ordering on legacy workflows.

Roadmap: Pass the raw ordered img_proc.pre array directly to VideoOverlay.tsx and iterate backward step-by-step to support arbitrary legacy operation permutations automatically.

Type Hardening, Environment-Aware S3 URLs & Branch Hygiene:

Replace remaining @typescript-eslint/no-explicit-any suppressions and console.error calls in OutputStep.tsx, MediaOutputView.tsx, and VideoOverlay.tsx with strict BackendImgProcStep / S3MetadataResponse interfaces and useNotificationStore alerts.

Externalize the hardcoded [<internal-cvf-api>/workflows/url/](<internal-cvf-api>/workflows/url/)... S3 presigned base URL in InputConfigPanel.tsx to environment config, expand Phase 2 searchable DataCatalogue previews, and enforce case-sensitive Git branch protection rules on GitHub Enterprise to prevent MultiZone vs. Multizone ref collisions on Windows/macOS.
