<script lang="ts">
/**
 * Player Routes Layout
 * Initializes stores and provides common data to all player routes
 * Shows navbar and tab navigation for player views
 */
import { page } from '$app/state';
import { goto } from '$app/navigation';
import { onMount } from 'svelte';
import {
  initializeDemo,
  hasConfigure,
  hasPrint,
  requestIifeRebuild,
  resetSession,
} from '#lib/stores/demo-state.ts';
import DemoSelector from '#lib/components/DemoSelector.svelte';
import IifeBuildPanel from '#lib/components/IifeBuildPanel.svelte';
import { isIifePlayerAvailable, parsePlayerType } from '#lib/config/player-runtime.ts';
import { installIifeMathRenderer } from '#lib/config/iife-math-renderer.ts';
import { parsePageLayout } from '#lib/config/page-layout.ts';
import type { LayoutData } from './$types';

let { data, children }: { data: LayoutData; children: any } = $props();

// IIFE pages render math with MathJax 3, so the player must find that renderer when it mounts.
// A failed import shows an error: the player would otherwise install MathJax 4 unnoticed.
let iifeMathReady = $state(false);
let iifeMathError = $state<string | null>(null);
$effect(() => {
  if (currentPlayerType !== 'iife' || iifeMathReady) return;
  installIifeMathRenderer().then(
    () => {
      iifeMathReady = true;
    },
    (error) => {
      console.error('[element-demo] Failed to install MathJax 3:', error);
      iifeMathError = error instanceof Error ? error.message : String(error);
    }
  );
});

// Initialize stores on mount - simple, no reactivity complexity
onMount(() => {
  initializeDemo({
    elementName: data.elementName,
    elementTitle: data.elementTitle,
    model: data.initialModel,
    session: data.initialSession,
    controller: null, // Will be loaded by PlayerLayout
    capabilities: data.capabilities,
    demos: data.demos,
    activeDemoId: data.activeDemoId,
  });
});

// Format element name for display
function formatElementName(name: string): string {
  return name
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

// Tab configuration - paths are derived from element name and preserve demo/mode/role parameters
const currentDemoParamRaw = $derived(page.url.searchParams.get('demo'));
const currentModeParam = $derived(page.url.searchParams.get('mode'));
const currentRoleParam = $derived(page.url.searchParams.get('role'));
const currentPlayerType = $derived(parsePlayerType(page.url.searchParams.get('player')));
const pageLayout = $derived(parsePageLayout(page.url.searchParams.get('layout')));
const knownDemoIds = $derived(new Set((data.demos || []).map((d) => d.id)));
const currentDemoParam = $derived.by(() => {
  if (!currentDemoParamRaw) {
    return data.activeDemoId || null;
  }
  return knownDemoIds.has(currentDemoParamRaw) ? currentDemoParamRaw : data.activeDemoId || null;
});

// Build query string with all relevant parameters
const buildQueryString = $derived((includeDeliveryParams: boolean) => {
  const params = new URLSearchParams();
  if (currentDemoParam) {
    params.set('demo', currentDemoParam);
  }
  if (includeDeliveryParams) {
    if (currentModeParam) {
      params.set('mode', currentModeParam);
    }
    if (currentRoleParam) {
      params.set('role', currentRoleParam);
    }
  }
  params.set('player', currentPlayerType);
  const str = params.toString();
  return str ? `?${str}` : '';
});

// Generate tabs dynamically based on discovered views
const tabs = $derived.by(() => {
  const generatedTabs = [];

  // Always add deliver (baseline delivery view)
  generatedTabs.push({
    id: 'deliver',
    label: 'Delivery',
    path: `/${data.elementName}/deliver${buildQueryString(true)}`,
    description: 'Interactive delivery view',
  });

  // Add dynamically discovered views
  for (const view of data.availableViews || []) {
    // Map view ID to route path
    // For delivery variants, use 'deliver' route with query param
    // For other views (author, print), use dedicated routes
    let routePath: string;
    let description = view.description;

    if (view.isDeliveryVariant) {
      // Delivery variants go to /deliver?variant=mobile
      const variantName = view.id.replace('delivery-', '');
      routePath = `/${data.elementName}/deliver${buildQueryString(true)}&variant=${variantName}`;
      description = description || `${view.label} variant`;
    } else {
      // Standard views have their own routes
      routePath = `/${data.elementName}/${view.id}${buildQueryString(false)}`;
    }

    generatedTabs.push({
      id: view.id,
      label: view.label,
      path: routePath,
      description,
    });
  }

  if (data.hasController) {
    generatedTabs.push({
      id: 'controller-source',
      label: 'Controller',
      path: `/${data.elementName}/controller-source${buildQueryString(false)}`,
      description: 'View controller source and package entry points',
    });
  }

  // Always add docs (generated documentation)
  generatedTabs.push({
    id: 'docs',
    label: 'Docs',
    path: `/${data.elementName}/docs${buildQueryString(false)}`,
    description: 'Generated element documentation',
  });

  // Always add source (code viewer)
  generatedTabs.push({
    id: 'source',
    label: 'Source',
    path: `/${data.elementName}/source${buildQueryString(false)}`,
    description: 'View source code',
  });

  return generatedTabs;
});

// Determine active tab from current path (use $derived in Svelte 5)
const activeTab = $derived(page.url.pathname.split('/')[2] || 'deliver');
const packageName = $derived(data.packageName || `@pie-element/${data.elementName}`);

// Import stores for mode, role, and theme
import { colorScheme, mode, role, theme } from '#lib/stores/demo-state.ts';
import { COLOR_SCHEMES } from '#lib/config/color-schemes.ts';

// Sync URL parameters with stores for bookmarkability
onMount(() => {
  const url = new URL(page.url);
  let needsUpdate = false;

  // Recover from malformed query strings where the full query was encoded as a key, e.g.:
  // ?demo%3Dmath-equations%26mode%3Dgather%26role%3Dstudent%26player%3Diife=
  for (const [key] of url.searchParams.entries()) {
    if (!key.startsWith('demo=')) continue;

    const recoveredParams = new URLSearchParams(key);
    for (const name of ['demo', 'mode', 'role', 'player']) {
      const recovered = recoveredParams.get(name);
      if (recovered && !url.searchParams.get(name)) {
        url.searchParams.set(name, recovered);
      }
    }
    url.searchParams.delete(key);
    needsUpdate = true;
  }

  // Demo parameter
  const currentDemoParam = url.searchParams.get('demo');
  const hasMultipleDemos = data.demos && data.demos.length > 1;
  if (hasMultipleDemos && (!currentDemoParam || !knownDemoIds.has(currentDemoParam))) {
    let recoveredDemoId: string | null = null;

    // Recover from malformed demo values like:
    // demo=math-equations&mode=gather&role=student&player=iife
    if (currentDemoParam?.includes('&')) {
      const candidateDemoId = currentDemoParam.split('&')[0];
      if (knownDemoIds.has(candidateDemoId)) {
        recoveredDemoId = candidateDemoId;
      }

      const malformedParts = new URLSearchParams(currentDemoParam);
      for (const key of ['mode', 'role', 'player']) {
        if (!url.searchParams.get(key)) {
          const recovered = malformedParts.get(key);
          if (recovered) {
            url.searchParams.set(key, recovered);
          }
        }
      }
    }

    url.searchParams.set('demo', recoveredDemoId || data.activeDemoId || 'default');
    needsUpdate = true;
  }

  // Mode parameter (only for deliver route)
  const isDeliverRoute = page.url.pathname.endsWith('/deliver');
  const playerParam = url.searchParams.get('player');

  if (
    !playerParam ||
    !['esm', 'iife'].includes(playerParam) ||
    (!isIifePlayerAvailable && playerParam !== 'esm')
  ) {
    url.searchParams.set('player', 'esm');
    needsUpdate = true;
  }
  if (url.searchParams.has('iifeSource')) {
    // Backward compatibility: remove deprecated remote/local source selector.
    url.searchParams.delete('iifeSource');
    needsUpdate = true;
  }

  if (isDeliverRoute) {
    const modeParam = url.searchParams.get('mode');
    if (modeParam && ['gather', 'view', 'evaluate'].includes(modeParam)) {
      mode.set(modeParam as 'gather' | 'view' | 'evaluate');
    } else if (!modeParam) {
      // Add current mode to URL
      url.searchParams.set('mode', $mode);
      needsUpdate = true;
    }

    // Role parameter
    const roleParam = url.searchParams.get('role');
    if (roleParam && ['student', 'instructor'].includes(roleParam)) {
      role.set(roleParam as 'student' | 'instructor');
    } else if (!roleParam) {
      // Add current role to URL
      url.searchParams.set('role', $role);
      needsUpdate = true;
    }
  }

  if (needsUpdate) {
    goto(url.toString(), { replace: true, reset: false });
  }
});

function updatePlayerUrl(updates: { player?: 'esm' | 'iife' }) {
  const url = new URL(page.url);
  const nextPlayer = updates.player || currentPlayerType;
  const switchedPlayerType = currentPlayerType !== nextPlayer;
  const switchingToIife = currentPlayerType !== 'iife' && nextPlayer === 'iife';
  url.searchParams.set('player', nextPlayer);
  url.searchParams.delete('iifeSource');
  if (switchingToIife) {
    requestIifeRebuild();
  }
  // Switching player runtime can leave stale in-memory state in mounted views.
  // Force a full document reload for ESM<->IIFE transitions to guarantee fresh
  // route data + component remounting semantics.
  if (switchedPlayerType && typeof window !== 'undefined') {
    window.location.assign(url.toString());
    return;
  }
  void goto(url.toString(), { refreshAll: true, reset: false });
}

function resetDemoSessionFromToolbar() {
  resetSession();
  if (typeof window !== 'undefined') {
    // Force a hard refresh so mounted custom elements and route state
    // immediately reflect cleared session input.
    window.location.assign(page.url.toString());
  }
}

function getDeliveryRoleModeUrl(viewMode: 'student' | 'scorer') {
  const url = new URL(page.url);
  if (viewMode === 'student') {
    url.searchParams.set('role', 'student');
    url.searchParams.set('mode', 'gather');
  } else {
    url.searchParams.set('role', 'instructor');
    url.searchParams.set('mode', 'evaluate');
  }
  return url.pathname + url.search;
}

// Bidirectional sync: URL ↔ stores
$effect(() => {
  const isDeliverRoute = page.url.pathname.endsWith('/deliver');
  if (isDeliverRoute) {
    const modeParam = page.url.searchParams.get('mode');
    const roleParam = page.url.searchParams.get('role');

    // Sync URL → stores (when URL changes from navigation)
    if (modeParam && ['gather', 'view', 'evaluate'].includes(modeParam)) {
      const newMode = modeParam as 'gather' | 'view' | 'evaluate';
      if (newMode !== $mode) {
        mode.set(newMode);
      }
    }

    if (roleParam && ['student', 'instructor'].includes(roleParam)) {
      const newRole = roleParam as 'student' | 'instructor';
      if (newRole !== $role) {
        role.set(newRole);
      }
    }

    // Sync stores → URL (when stores change programmatically)
    const url = new URL(page.url);
    let needsUpdate = false;

    if (modeParam !== $mode) {
      url.searchParams.set('mode', $mode);
      needsUpdate = true;
    }

    if (roleParam !== $role) {
      url.searchParams.set('role', $role);
      needsUpdate = true;
    }

    if (needsUpdate) {
      goto(url.toString(), { replace: true, reset: false });
    }
  }
});

// Handle theme toggle checkbox
function handleThemeToggle(event: Event) {
  const checkbox = event.target as HTMLInputElement;
  const newTheme = checkbox.checked ? 'dark' : 'light';
  theme.set(newTheme);
}

const isMcPopulatedBlank = $derived(data.elementName === 'mc-populated-blank');
let showAudioTranscript = $state(false);
</script>

<div class="flex flex-col" class:h-screen={pageLayout === 'app'}>
  <!-- Navbar -->
  <div class="bg-base-100 border-b border-base-300">
    <div class="navbar">
      <div class="flex items-center min-w-0 gap-1 flex-1">
        <a href="/" class="btn btn-ghost btn-sm shrink-0" title="All Elements">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
          </svg>
        </a>
        <a href="/{data.elementName}" class="btn btn-ghost text-xl gap-3 min-w-0 overflow-hidden">
          <img src="/pie-logo-orange.svg" alt="PIE Logo" class="w-10 h-10 shrink-0" />
          <div class="flex flex-col items-start min-w-0 overflow-hidden">
            <span class="font-bold truncate max-w-full">{formatElementName(data.elementName)}</span>
            <span class="text-xs opacity-70 truncate max-w-full">{packageName}</span>
          </div>
        </a>
      </div>
      <div class="shrink-0 flex items-center gap-2">
        <select
          class="select select-sm w-56 whitespace-nowrap"
          aria-label="Colour scheme"
          title="Colour scheme (pie-players)"
          data-testid="color-scheme-select"
          bind:value={$colorScheme}
        >
          {#each COLOR_SCHEMES as scheme (scheme.id)}
            <option value={scheme.id}>{scheme.name}</option>
          {/each}
        </select>
        <label class="swap swap-rotate">
          <input
            type="checkbox"
            class="theme-controller"
            value="dark"
            checked={$theme === 'dark'}
            onchange={handleThemeToggle}
          />
          <svg class="swap-on fill-current w-6 h-6" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
            <path d="M21.64,13a1,1,0,0,0-1.05-.14,8.05,8.05,0,0,1-3.37.73A8.15,8.15,0,0,1,9.08,5.49a8.59,8.59,0,0,1-.25-2A1,1,0,0,0,8,2.36,10.14,10.14,0,1,0,22,14.05,1,1,0,0,0,21.64,13Zm-9.5,6.69A8.14,8.14,0,0,1,7.08,5.22v.27A10.15,10.15,0,0,0,17.22,15.63a9.79,9.79,0,0,0,2.1-.22A8.11,8.11,0,0,1,12.14,19.73Z"/>
          </svg>
          <svg class="swap-off fill-current w-6 h-6" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
            <path d="M5.64,17l-.71.71a1,1,0,0,0,0,1.41,1,1,0,0,0,1.41,0l.71-.71A1,1,0,0,0,5.64,17ZM5,12a1,1,0,0,0-1-1H3a1,1,0,0,0,0,2H4A1,1,0,0,0,5,12Zm7-7a1,1,0,0,0,1-1V3a1,1,0,0,0-2,0V4A1,1,0,0,0,12,5ZM5.64,7.05a1,1,0,0,0,.7.29,1,1,0,0,0,.71-.29,1,1,0,0,0,0-1.41l-.71-.71A1,1,0,0,0,4.93,6.34Zm12,.29a1,1,0,0,0,.7-.29l.71-.71a1,1,0,1,0-1.41-1.41L17,5.64a1,1,0,0,0,0,1.41A1,1,0,0,0,17.66,7.34ZM21,11H20a1,1,0,0,0,0,2h1a1,1,0,0,0,0-2Zm-9,8a1,1,0,0,0-1,1v1a1,1,0,0,0,2,0V20A1,1,0,0,0,12,19ZM18.36,17A1,1,0,0,0,17,18.36l.71.71a1,1,0,0,0,1.41,0,1,1,0,0,0,0-1.41ZM12,6.5A5.5,5.5,0,1,0,17.5,12,5.51,5.51,0,0,0,12,6.5Zm0,9A3.5,3.5,0,1,1,15.5,12,3.5,3.5,0,0,1,12,15.5Z"/>
          </svg>
        </label>
      </div>
    </div>
    <div class="px-3 pb-2">
      <div>
        <div class="flex flex-wrap md:flex-nowrap items-center gap-2">
          {#if isIifePlayerAvailable}
            <div class="join">
              <button
                class="btn btn-sm join-item"
                class:btn-active={currentPlayerType === 'esm'}
                onclick={() => updatePlayerUrl({ player: 'esm' })}
                title="Use ESM player"
              >
                ESM
              </button>
              <button
                class="btn btn-sm join-item"
                class:btn-active={currentPlayerType === 'iife'}
                onclick={() => updatePlayerUrl({ player: 'iife' })}
                title="Use IIFE player"
              >
                IIFE
              </button>
            </div>
          {/if}
          <DemoSelector demos={data.demos || []} activeDemoId={data.activeDemoId || 'default'} />
          {#if activeTab === 'deliver'}
            <button
              class="btn btn-sm btn-outline"
              onclick={resetDemoSessionFromToolbar}
              title="Clear session input and reload"
              data-testid="toolbar-reset-session"
            >
              Reset Input
            </button>
            {#if isMcPopulatedBlank}
              <label class="flex items-center gap-1 text-sm cursor-pointer select-none">
                <input type="checkbox" class="checkbox checkbox-sm" bind:checked={showAudioTranscript} />
                Show Audio Transcript
              </label>
            {/if}
            <div class="join" aria-label="Demo role mode">
              <a
                href={getDeliveryRoleModeUrl('student')}
                class="btn btn-sm join-item"
                class:btn-active={$role === 'student' && $mode === 'gather'}
                aria-current={$role === 'student' && $mode === 'gather' ? 'page' : undefined}
                title="Student view - gather mode"
                data-testid="role-student"
              >
                Student
              </a>
              <a
                href={getDeliveryRoleModeUrl('scorer')}
                class="btn btn-sm join-item"
                class:btn-active={$role === 'instructor' && $mode === 'evaluate'}
                aria-current={$role === 'instructor' && $mode === 'evaluate' ? 'page' : undefined}
                title="Scorer view - evaluate mode"
                data-testid="role-instructor"
              >
                Scorer
              </a>
            </div>
          {/if}
        </div>
      </div>
      {#if currentPlayerType === 'iife'}
        <div class="mt-2">
          <IifeBuildPanel />
        </div>
      {/if}
    </div>
  </div>

  <!-- Tab Navigation using DaisyUI tabs -->
  <div role="tablist" class="tabs tabs-border bg-base-100 border-b border-base-300">
    {#each tabs as tab}
      {@const isDisabled =
        (tab.id === "author" && !$hasConfigure) ||
        (tab.id === "print" && !$hasPrint)}
      {@const isActive = activeTab === tab.id}
      <a
        href={tab.path}
        role="tab"
        class="tab"
        class:tab-active={isActive}
        class:tab-disabled={isDisabled}
        aria-disabled={isDisabled}
        tabindex={isDisabled ? -1 : 0}
        data-testid="tab-{tab.id}"
      >
        {tab.label}
      </a>
    {/each}
  </div>

  <!-- Page Content -->
  <div
    class="flex-1 bg-base-200"
    class:overflow-hidden={pageLayout === 'app'}
    class:rli-with-audio-transcript={isMcPopulatedBlank && showAudioTranscript}>
    {#if iifeMathError}
      <div class="alert alert-error m-4" role="alert">
        <div>
          <h3 class="font-bold">MathJax 3 failed to load for the IIFE player</h3>
          <p>{iifeMathError}</p>
          <p>Reload the page to try again.</p>
        </div>
      </div>
    {:else if currentPlayerType !== 'iife' || iifeMathReady}
      {@render children()}
    {/if}
  </div>
</div>
