<script lang="ts">
/**
 * Delivery Route
 * Shows the rendered PIE element for interaction
 */
import { page } from '$app/state';
import DeliveryPlayerLayout from '#lib/element-player/components/DeliveryPlayerLayout.svelte';
import '#lib/element-player/configure-loader.ts';
import {
  iifeBundleEndpoint,
  iifeBundleHost,
  parsePlayerType,
  type PlayerType,
} from '#lib/config/player-runtime.ts';
import { parsePageLayout } from '#lib/config/page-layout.ts';
import { get } from 'svelte/store';
import '@pie-element/element-player';
import {
  model,
  session,
  mode,
  role,
  partialScoring,
  controller,
  capabilities,
  updateSession,
  modelVersion,
  iifeBuildMeta,
  iifeBuildLoading,
  iifeBuildRequestVersion,
  theme,
  colorScheme,
} from '#lib/stores/demo-state.ts';
import { colorSchemeAttribute } from '#lib/config/color-schemes.ts';
import type { LayoutData } from '../$types';

let { data }: { data: LayoutData } = $props();

// Build element model from controller
let elementModel = $state<any>(null);
let elementSession = $state<any>({});
let modelError = $state<string | null>(null);
let esmModelReady = $state(false);
let modelRequestId = 0;
const debug = false;
const playerType = $derived<PlayerType>(parsePlayerType(page.url.searchParams.get('player')));
const layout = $derived(parsePageLayout(page.url.searchParams.get('layout')));

// Normalize session - ensure it's an object without imposing specific structure
const normalizeSession = (nextSession: any) => {
  return nextSession && typeof nextSession === 'object' ? nextSession : {};
};

function cloneValue<T>(value: T): T {
  if (value === null || typeof value !== 'object') {
    return value;
  }
  try {
    return structuredClone(value);
  } catch {
    try {
      return JSON.parse(JSON.stringify(value)) as T;
    } catch {
      return value;
    }
  }
}

const createSessionSignature = (value: unknown) => {
  try {
    const serialized = JSON.stringify(value);
    return serialized === undefined ? '__undefined__' : serialized;
  } catch {
    return `__unserializable__:${String(value)}`;
  }
};

const maxNestedArrayLength = (value: unknown, seen = new WeakSet<object>()): number => {
  if (Array.isArray(value)) {
    return Math.max(value.length, ...value.map((entry) => maxNestedArrayLength(entry, seen)));
  }
  if (!value || typeof value !== 'object') {
    return 0;
  }
  if (seen.has(value as object)) {
    return 0;
  }
  seen.add(value as object);
  return Math.max(
    0,
    ...Object.values(value as Record<string, unknown>).map((entry) =>
      maxNestedArrayLength(entry, seen)
    )
  );
};

const shouldRejectNonInteractiveSessionReplacement = (
  currentSession: Record<string, unknown>,
  nextSession: Record<string, unknown>
) => {
  const currentSignature = createSessionSignature(currentSession);
  const nextSignature = createSessionSignature(nextSession);
  if (currentSignature === nextSignature) {
    return false;
  }
  const currentKeys = Object.keys(currentSession);
  const nextKeys = Object.keys(nextSession);
  if (currentKeys.length > 0 && nextKeys.length === 0) {
    return true;
  }
  const currentArrayMax = maxNestedArrayLength(currentSession);
  const nextArrayMax = maxNestedArrayLength(nextSession);
  if (currentArrayMax > 0 && nextArrayMax === 0) {
    return true;
  }
  if (currentArrayMax > 1 && nextArrayMax < currentArrayMax) {
    return true;
  }
  return false;
};

const shouldCommitSession = ({
  currentMode,
  currentSession,
  nextSession,
}: {
  currentMode: string;
  currentSession: Record<string, unknown>;
  nextSession: Record<string, unknown>;
}) => {
  if (currentMode === 'gather') {
    return true;
  }
  return !shouldRejectNonInteractiveSessionReplacement(currentSession, nextSession);
};

const extractSessionFromEventDetail = (detail: unknown) => {
  if (!detail || typeof detail !== 'object') {
    return null;
  }

  const detailObj = detail as Record<string, unknown>;
  if ('session' in detailObj) {
    const sessionValue = detailObj.session;
    return sessionValue && typeof sessionValue === 'object' ? sessionValue : null;
  }

  const keys = Object.keys(detailObj);
  const metadataOnlyKeys = new Set(['complete', 'component']);
  const isMetadataOnly = keys.length > 0 && keys.every((key) => metadataOnlyKeys.has(key));
  if (isMetadataOnly) {
    return null;
  }

  return detailObj;
};

// The session an `updateSession` call makes of `baseSession`, or null when it changes nothing.
const patchSession = (
  baseSession: Record<string, unknown>,
  patchOrSessionId: Record<string, unknown> | string | null | undefined,
  maybeElementOrPatch?: Record<string, unknown> | string | null,
  maybePatch?: Record<string, unknown> | null
) => {
  const hasControllerSessionContext =
    typeof patchOrSessionId === 'string' &&
    typeof maybeElementOrPatch === 'string' &&
    !!maybePatch &&
    typeof maybePatch === 'object';
  const patch =
    patchOrSessionId && typeof patchOrSessionId === 'object'
      ? patchOrSessionId
      : maybePatch && typeof maybePatch === 'object'
        ? maybePatch
        : maybeElementOrPatch && typeof maybeElementOrPatch === 'object'
          ? maybeElementOrPatch
          : null;
  if (!patch || typeof patch !== 'object') {
    return null;
  }

  const hasChanges = Object.entries(patch).some(([key, value]) => baseSession[key] !== value);
  if (!hasChanges) {
    return null;
  }

  const patchWithCompatData = hasControllerSessionContext
    ? {
        ...patch,
        data: {
          ...((baseSession.data as Record<string, unknown>) ?? {}),
          ...patch,
        },
      }
    : patch;

  return cloneValue({ ...baseSession, ...patchWithCompatData });
};

// Apply session update callback for controller
const applySessionUpdate = (
  patchOrSessionId: Record<string, unknown> | string | null | undefined,
  maybeElementOrPatch?: Record<string, unknown> | string | null,
  maybePatch?: Record<string, unknown> | null
) => {
  const baseSession = normalizeSession(cloneValue(get(session)));
  const nextSession = patchSession(baseSession, patchOrSessionId, maybeElementOrPatch, maybePatch);
  if (!nextSession) {
    return Promise.resolve(get(session));
  }

  const currentMode = get(mode);
  if (
    !shouldCommitSession({
      currentMode,
      currentSession: baseSession as Record<string, unknown>,
      nextSession: normalizeSession(nextSession) as Record<string, unknown>,
    })
  ) {
    return Promise.resolve(get(session));
  }
  updateSession(nextSession);
  return Promise.resolve(get(session));
};

// Build the view model using the controller
const buildModel = async (
  requestId: number,
  currentModel: any,
  currentSession: any,
  currentMode: string,
  currentRole: string,
  currentPartialScoring: boolean,
  currentController: any,
  _currentPlayerType: PlayerType
) => {
  if (debug)
    console.log('[deliver] Building model...', { requestId, mode: currentMode, role: currentRole });

  if (requestId === modelRequestId) {
    esmModelReady = false;
  }

  if (!currentModel) {
    elementModel = null;
    esmModelReady = false;
    modelError = 'No model configuration found';
    console.error('[deliver] No model provided');
    return;
  }

  const modelFn = currentController?.model;
  if (!modelFn || typeof modelFn !== 'function') {
    modelError = currentController
      ? 'Controller model() function is required but not found'
      : 'Controller not loaded yet';
    elementModel = null;
    esmModelReady = false;
    if (currentController) {
      console.error('[deliver] Controller missing model() function');
    }
    return;
  }

  try {
    // Pass session as-is to controller - each element knows its own session structure
    // Don't normalize to {value: []} as different elements use different structures
    // (e.g., graphing-solution-set uses {answer: []})
    // IMPORTANT: Create a copy so we can detect if controller modifies it
    const sessionForController = JSON.parse(JSON.stringify(currentSession || {}));
    // A save through the callback also lands on the session `model()` was given, as a player's
    // does, so the commit below keeps it, a choice shuffle for one.
    const updateControllerSession = (...args: Parameters<typeof applySessionUpdate>) => {
      Object.assign(sessionForController, patchSession(sessionForController, ...args));
      return applySessionUpdate(...args);
    };

    const nextModel = await modelFn(
      currentModel,
      sessionForController,
      { mode: currentMode, role: currentRole, partialScoring: currentPartialScoring },
      updateControllerSession
    );

    if (requestId === modelRequestId) {
      if (!nextModel || typeof nextModel !== 'object') {
        throw new Error('Controller model() must return an object model');
      }
      elementModel = { ...nextModel, mode: currentMode };
      const currentSessionSnapshot = normalizeSession(cloneValue(get(session)));
      const nextSessionSnapshot = normalizeSession(cloneValue(sessionForController));
      const commitControllerSession = shouldCommitSession({
        currentMode,
        currentSession: currentSessionSnapshot as Record<string, unknown>,
        nextSession: nextSessionSnapshot as Record<string, unknown>,
      });
      elementSession = commitControllerSession
        ? cloneValue(nextSessionSnapshot)
        : cloneValue(currentSessionSnapshot);
      esmModelReady = true;

      // If controller modified the session (e.g., initialized answer array), update the store
      // This ensures the session panel shows the initialized session
      const sessionChanged =
        createSessionSignature(nextSessionSnapshot) !==
        createSessionSignature(currentSessionSnapshot);
      if (sessionChanged && commitControllerSession) {
        updateSession(nextSessionSnapshot);
      }

      modelError = null;
      if (debug) {
        console.log('[deliver] Model built successfully');
      }
    }
  } catch (err) {
    console.error('[deliver] Controller model error:', err);
    if (requestId === modelRequestId) {
      modelError = err instanceof Error ? err.message : 'Failed to build model';
      elementModel = null;
      esmModelReady = false;
    }
  }
};

// Rebuild model when dependencies change
// Note: Session changes do NOT trigger rebuild - they're handled by pie-element-player events
// Only rebuild when model, mode, role, partialScoring, or controller changes
$effect(() => {
  const currentModel = $model;
  // DON'T track currentSession here - we'll get it inside buildModel
  // Tracking it here causes the effect to re-run when session changes
  const currentMode = $mode;
  const currentRole = $role;
  const currentPartialScoring = $partialScoring;
  const currentController = $controller;
  const currentPlayerType = playerType;
  const currentModelVersion = $modelVersion;
  // Explicitly NOT including sessionVersion - session updates should not trigger model rebuild

  if (debug) {
    console.log('[deliver] Effect triggered, modelVersion:', currentModelVersion);
  }

  modelRequestId += 1;
  const requestId = modelRequestId;

  // Get current session value without tracking it in the effect
  buildModel(
    requestId,
    currentModel,
    get(session), // Read store imperatively; session changes should not retrigger model rebuild
    currentMode,
    currentRole,
    currentPartialScoring,
    currentController,
    currentPlayerType
  );
});

// Handle session changes from the element
function handleSessionChanged(event: CustomEvent) {
  const newSession = extractSessionFromEventDetail(event.detail);
  if (!newSession) {
    return;
  }
  const currentSessionSnapshot = normalizeSession(cloneValue(get(session)));
  const nextSessionSnapshot = normalizeSession(cloneValue(newSession));
  if (
    !shouldCommitSession({
      currentMode: $mode,
      currentSession: currentSessionSnapshot as Record<string, unknown>,
      nextSession: nextSessionSnapshot as Record<string, unknown>,
    })
  ) {
    elementSession = cloneValue(currentSessionSnapshot);
    return;
  }
  elementSession = cloneValue(nextSessionSnapshot);
  updateSession(nextSessionSnapshot);
}

function handleIifeControllerChanged(event: CustomEvent) {
  if (playerType !== 'iife') {
    return;
  }
  const detail = event.detail as any;
  const nextController = detail?.controller ?? detail;
  if (nextController) {
    controller.set(nextController);
  }
}

function handleBundleMeta(event: CustomEvent) {
  iifeBuildMeta.set({ ...(event.detail || {}), stage: 'completed', error: null });
}

function handleBuildState(event: CustomEvent) {
  const detail = (event.detail || {}) as {
    loading?: boolean;
    error?: string | null;
    stage?: string;
  };
  iifeBuildLoading.set(!!detail.loading);
  if (detail.stage) {
    iifeBuildMeta.update((prev) => ({
      source: prev?.source ?? 'local',
      url: prev?.url ?? '',
      hash: prev?.hash,
      duration: prev?.duration,
      cached: prev?.cached,
      stage: detail.stage,
      error: prev?.error ?? null,
    }));
  }
  if (detail.error) {
    iifeBuildMeta.update((prev) => ({
      source: prev?.source ?? 'local',
      url: prev?.url ?? '',
      hash: prev?.hash,
      duration: prev?.duration,
      cached: prev?.cached,
      stage: prev?.stage,
      error: detail.error,
    }));
  }
}
</script>

<DeliveryPlayerLayout
  elementName={data.elementName}
  model={$model}
  session={$session}
  {playerType}
  {layout}
  bind:mode={$mode}
  bind:playerRole={$role}
  bind:partialScoring={$partialScoring}
  bind:controller={$controller}
  capabilities={$capabilities}
  {debug}
>
  {#snippet children()}
    <pie-element-theme-daisyui theme={$theme}>
      <div class="delivery-view" class:page-layout={layout === 'page'} data-color-scheme={colorSchemeAttribute($colorScheme)}>
        {#if layout === 'page'}
          <div class="page-filler page-filler-before" data-testid="page-filler-before">
            <p>Page content above the item.</p>
          </div>
        {/if}
        <div class="element-container">
          <pie-element-player
            strategy={playerType}
            runtime-support-check="on"
            view="delivery"
            element-name={data.elementName}
            package-name={data.packageName}
            element-version={(data as LayoutData & { elementVersion?: string }).elementVersion || 'latest'}
            iife-bundle-endpoint={iifeBundleEndpoint}
            iife-bundle-host={iifeBundleHost}
            model={elementModel ?? undefined}
            session={elementSession ?? undefined}
            rebuildVersion={$iifeBuildRequestVersion}
            onsession-changed={handleSessionChanged}
            oncontroller-changed={handleIifeControllerChanged}
            onbundle-meta={handleBundleMeta}
            onbuild-state={handleBuildState}
          ></pie-element-player>
          {#if !esmModelReady}
            <div class="model-error">{modelError ?? 'Preparing view model...'}</div>
          {/if}
        </div>
        {#if layout === 'page'}
          <div class="page-filler page-filler-after" data-testid="page-filler-after">
            <p>Page content below the item.</p>
          </div>
        {/if}
      </div>
    </pie-element-theme-daisyui>
  {/snippet}
</DeliveryPlayerLayout>

<style>
  .model-error {
    margin: 1rem;
    padding: 0.75rem 1rem;
    background: #fff8e1;
    border: 1px solid #f1c232;
    border-radius: 4px;
    color: #8a6d3b;
    font-size: 0.9rem;
  }

  .delivery-view {
    height: 100%;
    max-height: 100%;
    overflow: auto;
  }

  .element-container {
    padding: 1rem;
    max-width: 100%;
  }

  .delivery-view.page-layout {
    height: auto;
    max-height: none;
    overflow: visible;
  }

  /* Enough page above and below the element for a swipe on it to scroll the document either way. */
  .page-filler {
    padding: 1rem;
  }

  .page-filler-before {
    min-height: 50vh;
  }

  .page-filler-after {
    min-height: 100vh;
  }
</style>
