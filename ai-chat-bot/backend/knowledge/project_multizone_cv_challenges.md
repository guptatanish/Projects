# Enterprise AI Platform — Multizone Computer Vision Framework (cv-platform-ui / libs/cvf) — Engineering Challenges Faced & Solutions

An end-to-end technical retrospective documenting the spatial geometry, schema serialization, browser media decoding, real-time streaming, state architecture, static analysis, headless testing, and monorepo DevOps challenges resolved while building the V2 Multizone Computer Vision (CV) Pipeline Builder & Execution Viewer (libs/cvf) inside the Enterprise AI Platform (cv-platform-ui) monorepo.

## Executive Summary Matrix

| Category | Challenge / Symptom | Root Cause | Production Solution |
| --- | --- | --- | --- |
| Spatial Coordinate Math | Floating zones, shrunk OSD polygons & permutation failures | Non-commutative transforms; raw-anchored UI crops paired with rotate → flip → crop backend order | Enforced canonical crop → resize → rotate → flip serialization + 4-stage LIFO inverse mapCoordinate() |
| CSS vs. Vector Layers | Double-rotated polygons & mirrored HUD text (DraggableZoneInfo) | CSS rotate()/scale(-1) on parent container rotated raw crop offsets twice & flipped DOM text | Stripped CSS transforms for flat video playback (flatAspectRatio) with pure JS SVG/centroid projection |
| Wire-Format Schemas | Skewed Un-Resize ratios, 360° drift & 2.1x stretched crops | Build used xywh while runtime img_proc.pre emitted tlbr; 360° bypassed checks; sideways wh swap | Computed tlbr deltas (crop[2] - crop[0]), modulo ((rawAngle % 360) + 360) % 360 & isSideways swap |
| Layout & Viewport | Vanished 0px output video player & clipped 1080p canvas modals | absolute inset-0 layers inside aspectRatio: 'auto' collapsed to 0px; flex modals lacked min-h-0 | Bound flatAspectRatio dynamically to videoWidth / videoHeight & added max-h-[90vh] + min-h-0 |
| API Runtime Validation | Cold-start ZodError crash on localhost:4200/computervision | Unseeded local DB returned undefined instead of [] on /services, /templates, /usecases | Normalized list schemas via z.array(...).nullish().transform((val) => val ?? []) |
| Media & Codec Ceilings | Infinite "Extracting frames..." spinner on HEVC / ProRes / AV1 | Browser <video> never fires onloadeddata/onseeked on unsupported codecs; WASM FFmpeg OOMs RAM | Added 3000ms race timeout + video.onerror UI states & designed Phase 2 server-side FFmpeg extraction |
| Real-Time SSE & Playback | Missed initial frames, shifted trim alerts, wiped masks & sync races | Stateless SSE missed 0..N frames; absolute vs. trimmed frame IDs; live updates overwrote inner_points_xy | Hybrid SSE + fetchHistorical gap backfill, $O(1)$ trim-offset indexing, mask merge & isMetadataSyncing locks |
| Graph & Store State | CanvasUIStore SRP bloat, false wipe alerts & stale "Completed" runs | Monolithic store; empty node slices triggered warnings; backend ignored daysLeft === 0 expiry | Extracted 10 pure adapters + wipeEngine, artifact-based checkHasDownstreamData & ExpiringCell override |
| Monorepo High-DPI UX | Scaling UI for 2K/4K control rooms risked breaking sibling apps | Editing global screens in tailwind.config.js alters cascades across 500+ monorepo PRs | Encapsulated min-[2560px]: / min-[3840px]: variants + useWindowWidth() & RESPONSIVE_CONFIG |
| SonarQube Quality Gates | Cognitive Complexity 36 (> 15 limit) & 22 test code smells | Deeply nested if/else parser in imageProcessingInputAdapter; .length assertions & redundant act() | Refactored parser to flat handlers lookup map; standardized .toHaveLength(N) across 11 Vitest suites |
| Headless JSDOM Testing | Hung video scrubbers, uncommitted Konva shapes & navigation errors | JSDOM lacks media decoding, 2D layout, <a download>, & React 18 batches synchronous pointer state | Built WeakMap async media mocks, __MOCK_POINTER__ Konva bridge with microtask yields & DOM stubs |
| Vite & Babel Toolchain | ENOENT optimizer crash & (18:33) Babel syntax crash | HMR ran before npm install after merge; clipboard stripped > as an HTML tag | Post-merge npm install + --force cache flush; spaced nested generics React.RefObject< Map<...> > |
| Git & Cross-OS DevOps | package-lock.json conflicts, Multizone dupes & HARD~1 error | Parallel develop waves; Windows NTFS vs. Linux Git casing; PowerShell ~ token expansion | Cascaded develop → MultiZone, regenerated lockfile, enforced casing & quoted git reset "HEAD~1" |

## 1. Spatial Geometry, Coordinate Spaces & Video Overlay Rendering

### 1.1 Non-Commutative Transformations, Three-Way Coordinate Drift & Canonical Backend Ordering

Category: Architecture, Coordinate Geometry & Backend Integration

The Problem / Symptom: When operators combined orthogonal rotations (90°, 180°, 270°), horizontal/vertical flips, crops, and resizes on an input frame (e.g., 1280×720 or 1920×1080), downstream ROI polygons, #9F4141B5 exclusion masks, and safety alert markers drifted off-target. In systematic permutation testing (Test 1 through Test 5), four of five operation sequences failed. Furthermore, during a validation run, a sequential multi-canvas baker aligned Zone 1 on a pedestrian walkway inside the browser preview, yet the backend's burned-in OSD video rendered person boxes accurately on pedestrians while shrinking and displacing static Zone 1-01 onto the perimeter fence and yard.

Root Cause: 2D affine operations do not commute ($R_{90} \circ C \neq C \circ R_{90}$). Auditing PreviewCanvas.tsx, ImageProcessingInputPanel.tsx, imageProcessingInputAdapter.ts, and OutputStep.tsx uncovered three interacting root causes:

Raw-Space Crop Invariance: PreviewCanvas.getMouseCoords applies inverse trigonometry (-combinedRotation and flip sign inversion) to viewport mouse coordinates, permanently anchoring cropRect ([x, y, w, h]) to the raw, unrotated intrinsic image (verified empirically when cropping ["crop", [62, 49, 582, 620]] remained unchanged after toggling flip and rotate).

Adapter Serialization Inversion: While bakeImage() used 9-argument ctx.drawImage to extract the raw crop patch before rotating/flipping, transformImageProcessingInputToBackend serialized rotate → flip → crop → resize—causing backend OpenCV (img_proc.pre) to rotate full frames first and cut the wrong physical region using raw coordinates.

Flattened Runtime State: extractTransforms() in OutputStep.tsx squashed ordered img_proc.pre arrays into an unordered TransformState object ({ rotate, crop, resize, flipX, flipY }), losing arbitrary operation order.

Iterations / Failed Approaches:

Iteration 1 — Multi-Canvas Sequential Baker (Rotate → Flip → Crop → Resize): Rewriting bakeImage into multi-pass canvases broke parity with PreviewCanvas.getMouseCoords (which still emitted raw crop coordinates) and misaligned backend OSD static zones.

Iteration 2 — Static 4-Corner Crop Projection (projectPoint): Projecting raw tlbr corners through a hardcoded Rotate → Flip helper worked only when users rotated prior to cropping and drifted on all other sequences.

Final Solution Implemented: Reverted ImageProcessingInputPanel.tsx to preserve raw-first baking, reordered transformImageProcessingInputToBackend in imageProcessingInputAdapter.ts to strictly serialize crop → resize → rotate → flip → fisheye, rendered raw video flat in MediaOutputView.tsx, and implemented a deterministic 4-stage LIFO inverse projection (Un-Resize → Un-Flip → Un-Rotate → Un-Crop → Screen Scale) in VideoOverlay.tsx (resolved across recent coordinate-fix branches):

```
// imageProcessingInputAdapter.ts — Canonical Forward Serialization Order

const totalRotation = (t?.rotation ?? 0) + (t?.rotateSlider ?? 0);

const isSideways = totalRotation % 180 !== 0;

const cropOp = getCropOperation(t?.crop);                         // 1. Crop on raw frame

if (cropOp) operations.push(cropOp);

const resizeOp = getResizeOperation(t?.resizeW, t?.resizeH, isSideways); // 2. Sideways-aware Resize

if (resizeOp) operations.push(resizeOp);

if (totalRotation !== 0) operations.push(['rotate', totalRotation]); // 3. Rotate

const flipOp = getFlipOperation(t?.flipH, t?.flipV);              // 4. Flip

if (flipOp) operations.push(flipOp);

```

```
// VideoOverlay.tsx — Exact LIFO Inverse Coordinate Projection

const mapCoordinate = (

  bx: number, by: number, transforms: RuntimeTransforms,

  origW: number, origH: number, activeWidth: number, activeHeight: number

) => {

  const rawAngle = transforms?.rotate || 0;

  const angle = ((rawAngle % 360) + 360) % 360;

  const crop = transforms?.crop;

  const hasCrop = Array.isArray(crop) && crop.length === 4;

  const rawCropX = hasCrop ? crop[0] : 0;

  const rawCropY = hasCrop ? crop[1] : 0;

  const cropW = hasCrop ? crop[2] - crop[0] : origW;

  const cropH = hasCrop ? crop[3] - crop[1] : origH;

  const isSwapped = angle === 90 || angle === 270;

  const rotCropW = isSwapped ? cropH : cropW;

  const rotCropH = isSwapped ? cropW : cropH;

  const resize = transforms?.resize;

  const targetW = Array.isArray(resize) && resize.length === 2 ? resize[0] : rotCropW;

  const targetH = Array.isArray(resize) && resize.length === 2 ? resize[1] : rotCropH;

  // 1. Un-Resize -> 2. Un-Flip -> 3. Un-Rotate -> 4. Un-Crop + Screen Scale

  let cx = bx * (rotCropW / targetW);

  let cy = by * (rotCropH / targetH);

  if (transforms?.flipX) cx = rotCropW - cx;

  if (transforms?.flipY) cy = rotCropH - cy;

  let unRx = cx, unRy = cy;

  if (angle === 90)       { unRx = cy;         unRy = cropH - cx; }

  else if (angle === 180) { unRx = cropW - cx; unRy = cropH - cy; }

  else if (angle === 270) { unRx = cropW - cy; unRy = cx; }

  return {

    x: (unRx + rawCropX) * (activeWidth / origW),

    y: (unRy + rawCropY) * (activeHeight / origH),

  };

};

```

Impact & Engineering Takeaway: Guaranteed 1:1 pixel parity across UI cropping, Zone Configuration canvases, OpenCV inference, and Output Preview overlays regardless of the order in which operators click UI tools.

### 1.2 CSS Container Double-Transformation & Mirrored HUD Text (DraggableZoneInfo)

Category: DOM/SVG Rendering & UI Architecture

The Problem / Symptom: On an outdoor industrial site pipeline configured with 180° rotation + vertical flip + crop ([591, 2, 689, 378]), Zone 1 was drawn tightly around a parked industrial vehicle, yet in the Output Preview the red polygon floated far off-target into the distant background and the DraggableZoneInfo HUD card rendered upside-down with backwards mirrored typography.

Root Cause: Wrapping <video> and <VideoOverlay> inside <div style={{ transform: 'rotate(180deg) scaleX(1) scaleY(-1)' }}> visually rotated and mirrored every child DOM text node while rotating raw-anchored crop offsets (rawCropX = 591, rawCropY = 2) a second time in screen space.

Iterations / Failed Approaches:

Iteration 1 — Unified CSS Transform Container: Simplified JS math but mirrored all HUD text and double-rotated raw crop offsets.

Iteration 2 — Split renderMode="graphics" | "chips" Dual Passes: Rendering SVG graphics inside the CSS wrapper and HUD chips outside restored upright text, but SVG polygons still drifted because CSS-transforming the video clashed with raw-space crop coordinates.

Final Solution Implemented: Removed getTransformStyles and stripped all CSS rotate()/scale() transforms from MediaOutputView.tsx, rendering both <video> and a single <VideoOverlay renderMode="all"/> in one flat coordinate plane where mapCoordinate() projects both polygon vertices and upright HUD centroids.

Impact & Engineering Takeaway: Eliminated mirrored typography, halved overlay component renders, and avoided synchronizing competing CSS and SVG matrix engines.

### 1.3 Build-Time xywh vs. Runtime tlbr Crop Divergence, 360° Modulo & Sideways Resize Swapping

Category: Wire-Format Contracts & Geometric Edge Cases

The Problem / Symptom: Offset crops skewed polygon dimensions (cropW inflating from 689 to 1280), backend payloads containing "angle": 360 or negative angles bypassed 90°/180°/270° checks, and 90°/270° crops paired with iwm_resize stretched polygons by ~2.1x.

Root Cause: Build-time adapters serialize ['crop', [x, y, w, h]] ([591, 2, 689, 378]), whereas the backend execution compiler converts img_proc.pre ipt_crop into tlbr ([x1, y1, x2, y2] $\rightarrow$ [591, 2, 1280, 380]). Additionally, explicit [90, 270].includes(angle) checks failed on 360 or negative angles, and sideways 90°/270° rotations inverted iwm_resize wh dimensions ([379, 804] vs. 803×379 crop).

Final Solution Implemented: Computed explicit tlbr deltas (cropW = crop[2] - crop[0], cropH = crop[3] - crop[1]), normalized all angles via ((rawAngle % 360) + 360) % 360, swapped target [w, h] in getResizeOperation when totalRotation % 180 !== 0, and added sideways resize axis-swap detection (isCropSwapped).

Impact & Engineering Takeaway: Always verify numeric tuple semantics at both build-time (operation) and runtime (img_proc.pre) boundaries rather than assuming identical array layouts.

### 1.4 Zero-Height Flex Container Collapse (0px) & Viewport Overflow on High-Res Canvases

Category: CSS Layout & Responsive Viewport Scaling

The Problem / Symptom:

Setting style={{ aspectRatio: 'auto' }} on <button ref={containerRef}> after removing CSS transforms caused the entire video player and SVG overlay to vanish from the Output Preview tab (leaving only TimelineControl), preceded briefly by Uncaught ReferenceError: wrapperAspectRatio is not defined when cleaning up getTransformStyles.

In TransformModal and KeyframeModal, 1920×1080 canvases overflowed compact laptop viewports, pushing action footers off-screen.

Root Cause: Both <video> and <VideoOverlay> inside containerRef use position: absolute; inset: 0, contributing 0px intrinsic height to their parent when aspectRatio is 'auto'. Meanwhile, flex modal bodies wrapping <canvas> lacked min-h-0 and viewport height clamps.

Final Solution Implemented: Computed flatAspectRatio dynamically from videoDimensions.width / videoDimensions.height on onLoadedMetadata (defaulting to '16 / 9' prior to metadata load) on containerRef, and enforced max-h-[90vh] + min-h-0 flex scaling across canvas modals:

```
const flatAspectRatio =

  videoDimensions.width && videoDimensions.height

    ? `${videoDimensions.width} / ${videoDimensions.height}`

    : '16 / 9';

```

Impact & Engineering Takeaway: Prevented 0px collapse while matching non-standard CCTV aspect ratios (e.g., 4:3) without letterboxing skew, and kept modal action buttons accessible across laptop and 4K screens.

### 1.5 Mathematical & Non-Affine Boundary Constraints (WebGL Fisheye, Asymmetric Resize & Edge Clamping)

Category: Mathematical Risk Audit & QA Gating

The Problem / Symptom: Before production sign-off, an architectural audit evaluated geometric regimes where linear affine inversion (mapCoordinate) alone cannot guarantee exact pixel alignment.

Root Cause: (1) applyHeadlessFisheye warps pixels radially on the GPU via $f = 1.0 + u_k \cdot r^2$, which is non-linear; (2) unlocked asymmetric resizing (isLocked = false) assumes stretch scaling in mapCoordinate, which diverges if backend iwm_resize applies aspect-preserving letterbox padding; and (3) dynamic bounding boxes overhanging crop edges that are clamped to 0 by backend detectors un-crop to rawCropX/rawCropY.

Final Solution Implemented: Isolated orthogonal affine pipelines as 100% deterministic for V2 release and established explicit QA test gates and Phase 2 specifications for Newton-Raphson radial root-finding on fisheye overlays, continuous 2D rotation matrices, and backend iwm_resize padding-offset subtraction.

Impact & Engineering Takeaway: Documenting exact mathematical boundaries upfront prevents silent surprises in specialized fisheye CCTV deployments.

## 2. Data Parsing, Bidirectional Schema Adapters & API Resilience

### 2.1 Runtime ZodError Crashes Against Unseeded Local Databases (apiClient.ts)

Category: Runtime API Validation & Developer Experience

The Problem / Symptom: Opening http://localhost:4200/computervision against a fresh local backend threw apiClient.ts:99 [CVF API] Validation error: ZodError (Invalid input: expected array, received undefined), crashing fetchAllServices $\rightarrow$ TemplatesStore.ts:43 $\rightarrow$ ServicesHome.tsx:26.

Root Cause: cvfApiClient.get validated /services, /templates, and /usecases with strict z.array(...) schemas, whereas unseeded local databases returned an empty body (undefined) instead of [].

Iterations / Failed Approaches: Disabling Zod in apiClient.ts or swallowing exceptions in ServicesHome.tsx was rejected because it would hide genuine item-level contract regressions.

Final Solution Implemented: Updated collection schemas in libs/cvf/src/lib/core/api/api.ts with .nullish().transform((val) => val ?? []):

```
export const fetchServices = async (): Promise<Service[]> =>

  cvfApiClient.get('/services', {

    schema: z.array(ServiceSchema).nullish().transform((val) => val ?? []),

  });

```

Impact & Engineering Takeaway: Eliminated cold-start crashes on unseeded dev/CI environments while keeping strict per-record validation intact.

### 2.2 Mutually Exclusive Frame-Sampling Modes (fps vs. datadump_interval / delay_ms) & NaN Resize Guards

Category: Bidirectional UI-to-Python Serialization Integrity

The Problem / Symptom: Partially cleared resolution inputs risked injecting ["resize", [NaN, NaN]] or [0, 0] into backend seq_data payloads, while sending non-zero values in both frame-rate and time-interval fields caused conflicting sampling behavior in Python writers and readers.

Root Cause: Input preprocessing (imageProcessingInputAdapter.ts) uses sentinel fps: "-1" for native unthrottled FPS (0 in UI) vs. delay_ms, while output formatting (imageProcessingOutputAdapter.ts) converts UI seconds into millisecond strings (datadump_interval) mutually exclusively against fps: "60".

Final Solution Implemented: Added Number.parseInt(..., 10) positivity and !Number.isNaN guards before emitting resize tuples, enforced strict mutual exclusion between 'frames' and 'time' modes (fps: "0" when datadump_interval > 0, and datadump_interval: "0" on untouched 60 FPS defaults), and verified round-trip parity with unit tests.

Impact & Engineering Takeaway: Guaranteed 100% schema-valid seq_data payloads across default, hydrated, and partially edited UI states.

### 2.3 Legacy fisheye Tuple-to-Object Migration & Polymorphic Config Hydration

Category: Schema Evolution & Defensive State Hydration

The Problem / Symptom: Hydrating saved workflows lost custom fisheye slider settings (reverting distortion to 50) and crashed when legacy templates or Zustand partial merges supplied node configs in varying wrapper shapes.

Root Cause: Backend fisheye parameters migrated from positional arrays to { fisheye_wh, distortion, crop, rotate, horizontal, vertical } objects, while hydrated node data arrived across four shapes: raw arrays, { configs: [...] }, nested { data: { config: ... } } React Flow objects, or indexed Record dictionaries ({ '0': { ... } }) from Zustand object spreads.

Final Solution Implemented: Updated parseBackendOperations to inspect !Array.isArray(params) with explicit !== undefined && !== null checks on fisheye fields, and built defensive hydration resolvers (resolveOverlayHydration, resolveOutputHydration, extractUiConfigs, zoneAdapter BGRA/HEX and PLACEHOLDER NAME filters) to normalize all wrapper shapes cleanly.

Impact & Engineering Takeaway: Achieved backward-compatible, crash-free workflow loading across both legacy templates and newly authored V2 pipelines.

## 3. Browser Media Decoding, Real-Time SSE Streaming & Playback Synchronization

### 3.1 Infinite Extraction Spinner Deadlock & HTML5 Video Codec Ceiling (KeyframeModal.tsx)

Category: Browser Media APIs & Client Memory Ceilings

The Problem / Symptom: Uploading videos (< 100 MB) encoded in H.265/HEVC, Apple ProRes, 10-bit H.264, or AV1 trapped KeyframeModal.tsx indefinitely on "Extracting frames..." without error feedback.

Root Cause: Offscreen HTML5 <video> elements never fire onloadeddata or onseeked when the browser lacks native demuxer/hardware codec support, leaving unguarded Promises pending forever.

Iterations / Failed Approaches: Evaluated client-side @ffmpeg/ffmpeg (WebAssembly) transcoding, but rejected it for production because ~30 MB WASM downloads, SharedArrayBuffer COOP/COEP header requirements, and in-RAM transcoding of 100 MB 4K streams caused severe main-thread freezes and tab OOM crashes.

Final Solution Implemented: Wired explicit video.onerror handlers and wrapped waitForVideoReady and waitForSeek in a 3000ms race timeout (TIMEOUT_MS = 3000) with listener cleanup to surface actionable codec error states immediately, while designing server-side FFmpeg / S3-Lambda lazy frame extraction as the Phase 2 architecture:

```
const TIMEOUT_MS = 3000;

const waitForSeek = (video: HTMLVideoElement, time: number): Promise<void> =>

  new Promise((resolve, reject) => {

    const timer = setTimeout(() => {

      cleanup();

      reject(new Error('Keyframe extraction timed out: unsupported video codec.'));

    }, TIMEOUT_MS);

    const cleanup = () => {

      clearTimeout(timer);

      video.onseeked = null;

      video.onerror = null;

    };

    video.onseeked = () => { cleanup(); resolve(); };

    video.onerror = () => { cleanup(); reject(new Error('Video decode error.')); };

    video.currentTime = time;

  });

```

Impact & Engineering Takeaway: Bounded failure latency to 3 seconds maximum while keeping client-side H.264 scrubbing instantaneous and zero-overhead.

### 3.2 Live SSE Frame Gaps, Trim-Relative $O(1)$ Buffer Indexing & Exclusion Mask (inner_points_xy) Overwrites

Category: Real-Time Telemetry Synchronization & Data Integrity

The Problem / Symptom: In OutputStep.tsx and MediaOutputView.tsx: (1) connecting EventSource mid-run missed frames 0..N (or frames dropped during transient reconnects); (2) trimmed runs (trim_start > 0) displayed detections and #BB0023 timeline alert dots out of sync with the video frame; and (3) incoming live frame.audit_details.Zone payloads erased inner_points_xy exclusion masks.

Root Cause: SSE streams are stateless and emit only live frames; backend Frame Number values are absolute to the untrimmed source video while player playback is relative to trimStart; and live Zone audit payloads omit static inner_points_xy cutout arrays.

Final Solution Implemented:

Hybrid SSE + Historical Backfill: Tracked lastAbsoluteFrameRef; on receiving firstLiveFrameNumber, OutputStep awaits fetchHistorical(currentLastFrame, flowId, firstLiveFrameNumber) and resets firstLiveFrameReceived = false whenever EventSource.CONNECTING fires after a network drop.

Trim-Relative Indexing: Computed relativeFrameNum = Math.floor(absoluteFrameNum - trimStart * currentBatchFps) so requestAnimationFrame resolves metadataBuffer.current.get(Math.round(clampedRelativeTime * fps)) in $O(1)$ time.

Non-Destructive Mask Merge: Preserved existing.inner_points_xy inside setStaticZones whenever live zone updates arrive.

Impact & Engineering Takeaway: Delivered zero-gap telemetry across live SSE streams and S3 archives without losing inner exclusion masks or trim alignment.

### 3.3 Premature Playback Race Conditions & Pointer-Blocking Sync Overlays (MediaOutputView.tsx)

Category: Async UI Synchronization & Interaction Design

The Problem / Symptom: Operators could click play or scrub TimelineControls (00:00:05 / 00:00:10) while <Spinner dots/> was still syncing metadata—viewing un-audited video with missing alerts—or found DraggableZoneInfo HUD cards blocked by the full-screen spinner layer, alongside NaN time readouts when duration === 0.

Final Solution Implemented: Added if (isMetadataSyncing) return; guards across togglePlay, handleSeek, jumpToNextEvent, and jumpToPrevEvent, set disabled={isMetadataSyncing} on the container button, hid the center Play icon during sync (!isPlaying && !isMetadataSyncing), layered <Spinner dots/> with z-30 pointer-events-none beneath z-40 VideoOverlay (pointer-events-auto HUD cards), and added NaN / duration === 0 guards in TimelineControls.tsx.

Impact & Engineering Takeaway: Prevented false-negative safety reviews on unsynced buffers while keeping floating telemetry cards continuously interactive.

## 4. State Management, $N \times M$ Graph Architecture & Monorepo Isolation

### 4.1 Decoupling CanvasUIStore.ts (SRP) & Scaling to $15 \times 5$ Multi-Zone Orchestration + 10-Day Run Expiry

Category: Domain Architecture & Single Responsibility Principle

The Problem / Symptom: Scaling to V2 requirements (15 zones × 5 actions–510) with polygons, directional lines, inverse zones, bidirectional Zone List/Canvas highlighting, and reactive Detector/Tracker class filtering bloated CanvasUIStore.ts (flagged for SRP violation in PR review), while RunHistory.tsx continued showing 'Completed' on runs past their 10-day S3 retention limit (daysLeft === 0).

Final Solution Implemented: Split React Flow orchestration into LegacyReactFlow.tsx and RoiReactFlow.tsx governed by PipelineConnectionRules.ts; separated pure node state (CanvasUIStore.ts), execution state (PipelineStore.ts, TestRunStore.ts), hydration (hydrationEngine.ts), edge traversal (graphTraversalEngine.ts), and serialization (*Adapter.ts + pipelineExporter.ts); and added ExpiringCell in RunHistory.tsx to override 'Completed' with 'Expired' when row.daysLeft === 0.

Impact & Engineering Takeaway: Kept $N \times M$ canvas editing fast, modular, and unit-testable in isolation while enforcing retention compliance in the UI.

### 4.2 Stale Downstream Spatial Artifacts vs. False-Positive Reset Warnings (wipeEngine.ts)

Category: Graph State Integrity

The Problem / Symptom: Replacing input media or changing spatial preprocessing invalidated downstream zones, bounding boxes, and crops, yet checking Boolean(zoneData) or Object.keys(...) triggered false-positive reset confirmation modals on freshly dropped, unconfigured nodes—and resetting CanvasUIStore alone left stale baked images in ReaderStore.

Final Solution Implemented: Implemented artifact-level checkHasDownstreamData (objects.length > 0, zones.length > 0, configs.length > 0, crop.w > 0 && crop.h > 0, or active unwrap) prior to prompting, then atomically invoked wipeEngine.ts (resetKeyframeDependentNodes() / resetImageProcessingDependentNodes()), ReaderStore.setTransformImage(null), and authenticated OIDC S3 keyframe upload.

Impact & Engineering Takeaway: Prevented silent coordinate corruption on media changes without causing alert fatigue on empty graphs.

### 4.3 Encapsulating 2K & 4K High-DPI Scaling Without Global tailwind.config.js Regressions

Category: Monorepo CSS Isolation & Responsive Design

The Problem / Symptom: Supporting both 1080p laptops and 2560px (2K) / 3840px (4K) control-room displays raised a PR review question on whether to mutate global screens in tailwind.config.js vs. using local arbitrary variants.

Root Cause: In a multi-team Nx monorepo (500+ closed PRs across apps/studio, libs/datasets, libs/challenges, libs/cvf), modifying global Tailwind screens alters container widths and responsive cascades across sibling apps.

Final Solution Implemented: Combined encapsulated Tailwind arbitrary variants (min-[2560px]:, min-[3840px]:) inside CVF panels with a typed useWindowWidth() + RESPONSIVE_CONFIG ('DEFAULT' | '2K' | '4K') map to drive @enterprise/components-react size and typography variant props dynamically.

Impact & Engineering Takeaway: Delivered crisp 2K/4K ergonomics across libs/cvf with zero global CSS blast radius.

### 4.4 Upload File-Type & Media Trim-Range Input Validation Gaps

Category: Defensive Input Validation

The Problem / Symptom: PR audits on DataInputStep.tsx (handleFileUpload) and RunPipelineDrawer.tsx (trimPayload) caught missing file-extension validation and unguarded [trim_start, trim_end] range submissions.

Final Solution Implemented: Enforced strict MIME/extension allowlists in DataInputStep.tsx, validated numeric trim_end > trim_start >= 0 bounds in RunPipelineDrawer.tsx, and clamped playback end times (Math.min(numTrimEnd, totalVidDuration)) in MediaOutputView.tsx.

Impact & Engineering Takeaway: Blocked invalid media payloads at the UI boundary before consuming backend GPU worker capacity.

## 5. Static Analysis (SonarQube), JSDOM Unit Testing & Type Safety

### 5.1 SonarQube Cognitive Complexity Violation (36 vs. 15 Allowed) in imageProcessingInputAdapter.ts

Category: Static Analysis & Maintainability

The Problem / Symptom: SonarQube failed parseBackendOperations in imageProcessingInputAdapter.ts with Cognitive Complexity 36 against the maximum 15 allowed.

Root Cause: A single operations.forEach loop nested a 5-branch if / else if ladder (crop, resize, flip, rotate, fisheye), three separate flip axis conditionals, and five inline fisheye nullish ternaries.

Final Solution Implemented: Extracted a typed ParsedOperations state object and replaced branching ladders with a flat handlers: Record<string, (params: unknown) => void> dispatch dictionary:

```
const handlers: Record<string, (params: unknown) => void> = {

  crop: (params) => {

    if (Array.isArray(params) && params.length === 4) {

      state.rawCrop = [Number(params[0]), Number(params[1]), Number(params[2]), Number(params[3])];

    }

  },

  flip: (params) => {

    if (params === 'hor' || params === 'both') state.flipH = true;

    if (params === 'ver' || params === 'both') state.flipV = true;

  },

  rotate: (params) => { state.rotation = Number(params) || 0; },

  // resize & fisheye handlers...

};

operations.forEach(([action, params]) => handlers[String(action)]?.(params));

```

Impact & Engineering Takeaway: Dropped Cognitive Complexity well below 15 while making future operation types plug-and-play.

### 5.2 Remediation of 22 SonarQube Test Smells & Zero-any PR Hygiene

Category: Code Quality & TypeScript Strictness

The Problem / Symptom: SonarQube flagged 19 generic .length assertions (expect(x.length).toBe(N)), 3 redundant await act(async () => ...) calls wrapping fireEvent.loadedMetadata in KeyframeModal.spec.tsx (lines 202, 223, 249), and duplicate string literals across 11 Vitest suites; PR audits also flagged any casts (CustomReactFlow.tsx, SelectObjectsTab.tsx), magic 'loading' strings (ZoneConfigPanel.tsx), and raw console.log/console.error calls.

Final Solution Implemented: Standardized .toHaveLength(N) across all 11 spec files, unwrapped redundant act() blocks around RTL fireEvent calls, extracted test/status constants (LOC_BOUNDING_BOX, COLOR_RED_HEX, status enums), replaced any casts with strict store/API interfaces, removed console.log statements, and routed errors through useNotificationStore.

Impact & Engineering Takeaway: Achieved green SonarQube quality gates, richer Vitest failure diffs, and strict compile-time safety.

### 5.3 Emulating HTML5 Video Decoding, Konva Canvas Drawing & React 18 Batching in Headless JSDOM

Category: Unit Testing Infrastructure

The Problem / Symptom: Vitest suites hung on <video> seek loops (KeyframeModal.spec.tsx), failed to commit drawn shapes on mouseDown → mouseMove → mouseUp (ZoneCanvas.spec.tsx), and threw JSDOM "Not implemented: navigation" / missing URL.createObjectURL / static asset import errors (OutputStep.spec.tsx, pipelineExporter.spec.ts).

Root Cause: JSDOM lacks media decoding (readyState: 0), Konva 2D layout engines, and download navigation, while React 18 batches synchronous setIsDrawing(true) updates so immediate fireEvent.mouseMove calls read stale closures.

Final Solution Implemented: Built WeakMap-backed HTMLMediaElement.prototype descriptors scheduling async onseeked events via Promise.resolve().then(...), created a globalThis.__MOCK_POINTER__ react-konva mock bridge with await Promise.resolve() microtask yields between pointer events and beforeEach dummyImage (1000×800) initialization, and stubbed HTMLAnchorElement.prototype.click, URL.createObjectURL, SVG/PNG imports, and partial @enterprise/components-react mocks.

Impact & Engineering Takeaway: Enabled fast, deterministic CI unit test execution for media and canvas components without heavyweight browser runners.

## 6. Build Tooling, Monorepo Merge Cascades & Cross-OS Git Hygiene

### 6.1 Vite HMR & Esbuild Optimizer Crash (ENOENT: @microsoft/fetch-event-source) After Branch Merges

Category: Build Tooling & Dependency Pre-Bundling

The Problem / Symptom: Merging origin/develop while Vite HMR was active reloaded libs/shared-ui/src/utils/auth.ts and crashed prepareEsbuildOptimizerRun with Error: ENOENT: no such file or directory, open '.../node_modules/@microsoft/fetch-event-source/lib/esm/index.js'.

Root Cause: Vite detected the newly merged ESM import in auth.ts and triggered esbuild pre-bundling before npm install materialized the package on disk.

Final Solution Implemented: Stopped Vite (Ctrl + C), ran npm install, and restarted with npm run dev -- --force to flush stale .vite/deps metadata.

Impact & Engineering Takeaway: Standardized mandatory npm install + optimizer cache resets whenever upstream merges touch package.json.

### 6.2 Vite vite:react-babel Pre-Transform Crash on Sanitizer-Stripped TypeScript Ref Generics

Category: Transpiler & Toolchain Edge Cases

The Problem / Symptom: vite:react-babel (@babel/parser) threw MediaOutputView.tsx: Unexpected token, expected ";" (18:33) on metadataBuffer: React.RefObject>;.

Root Cause: Web/clipboard HTML sanitizers matched unspaced > as an unknown raw HTML tag and stripped it during code transfer, leaving invalid syntax.

Final Solution Implemented: Added explicit whitespace inside nested angle brackets (metadataBuffer: React.RefObject< Map<number, FrameMetadata> >;), preventing HTML tag matching while remaining 100% valid TypeScript.

Impact & Engineering Takeaway: Eliminated silent clipboard token corruption on nested TypeScript generics.

### 6.3 Multi-Wave package-lock.json & Vitest Merge Conflicts Across develop and MultiZone

Category: Monorepo Dependency & Test Synchronization

The Problem / Symptom: Merging fast-moving origin/develop commits into MultiZone hit multi-file conflicts in Wave 1 (63 files: package.json, package-lock.json) and Wave 2 (165 files: root setupTests.ts, libs/cvf/setupTests.ts, DataCatalogue.spec.tsx, Jenkinsfile, sonar-project-prod.properties, package-lock.json).

Root Cause: Parallel teams landed SonarQube configs and React Query/Vitest store mocks on develop while MultiZone accumulated CV V2 PRs; hand-editing conflicted package-lock.json markers risks corrupting SHA integrity hashes.

Final Solution Implemented: Enforced a top-down cascade (origin/develop $\rightarrow$ MultiZone $\rightarrow$ feature branches), resolving source/spec files in VS Code's Merge Editor first and regenerating the lockfile deterministically via git checkout --ours package-lock.json && npm install.

Impact & Engineering Takeaway: Resolved conflicts once centrally on MultiZone and kept lockfile integrity and Vitest suites 100% green.

### 6.4 PR Scope Isolation, Case-Insensitive Branch Duplication & PowerShell Reset Syntax ("HEAD~1")

Category: Source Control & Cross-OS Developer Ergonomics

The Problem / Symptom: (1) Continuing media-query work risked polluting the open feature/Test-Run PR (plus a feature/Meadia-Queires naming typo); (2) git checkout Multizone on Windows created a duplicate remote origin/Multizone alongside origin/MultiZone; (3) pushing feature/Media-Queries failed with non-fast-forward (fetch first) rejections; and (4) running git reset HARD~1 in Windows PowerShell failed with fatal: ambiguous argument 'HARD~1'.

Root Cause: Windows NTFS .git/refs/heads/ is case-insensitive while Linux GitHub Enterprise is case-sensitive; PowerShell expands unquoted ~ characters; and HARD~1 conflated --hard (which would have wiped uncommitted work) with HEAD~1.

Final Solution Implemented: Branched feature/Media-Queries cleanly off feature/Test-Run with -u upstream tracking, standardized git pull origin <branch> --rebase instead of destructive force-pushes, pruned duplicate-cased remote refs (git push origin --delete Multizone), and used quoted mixed resets (git reset "HEAD~1") in PowerShell to undo commits safely without losing working-tree edits.

Impact & Engineering Takeaway: Kept PR scopes isolated, preserved linear Git history, and prevented cross-OS ref collisions and accidental data loss on Windows workstations.

## 7. Key Engineering Lessons Learned

Trace Coordinate Origins & Never Flatten Non-Commutative Pipelines: Auditing PreviewCanvas.getMouseCoords proved crops lived in raw intrinsic space—making canonical Crop → Resize → Rotate → Flip forward serialization and pure LIFO mapCoordinate() inverse projection on a flat <video> plane vastly cleaner and more reliable than mixing CSS container transforms with flattened state objects.

Validate Strictly on Record Shape, Forgive Gracefully on Empty Collections: Pairing strict item-level Zod schemas with .nullish().transform((val) => val ?? []) and defensive wrapper hydration protects against contract drift without breaking cold-start local or CI environments.

Bound Browser Media Promises & Respect Client RAM Limits: Native HTML5 <video> events fail silently on unsupported enterprise codecs (HEVC, ProRes), while client-side WASM transcoding (@ffmpeg/ffmpeg) OOMs on large 4K files; combining 3000ms timeout guards for instant client H.264 scrubbing with server-side FFmpeg extraction achieves both speed and universal codec support.

Design Live Telemetry for Mid-Stream Joins & Partial Payloads: Pairing stateless SSE streams (connectSSE) with REST range backfilling (fetchHistorical), trim-relative $O(1)$ buffer indexing, and non-destructive state merges (inner_points_xy) prevents subtle frame drops and mask erasures in production.

Isolate Adapters, Dispatch Maps & Styles in Multi-Team Monorepos: Keeping Zustand stores separate from pure *Adapter.ts modules, replacing deep if/else ladders with dictionary dispatchers ($\le 15$ Cognitive Complexity), and scoping 2K/4K arbitrary Tailwind variants locally ensures maintainable, regression-free scaling across large engineering teams.
