<script lang="ts">
import '../app.css';
import '@pie-players/pie-theme/color-schemes.css';
import { onMount } from 'svelte';
import { DEFAULT_COLOR_SCHEME, isColorScheme } from '#lib/config/color-schemes.ts';
import { colorScheme, theme } from '#lib/stores/demo-state.ts';
import '@pie-element/element-theme-daisyui';

const { children } = $props();

onMount(() => {
  // Initialize theme from localStorage or system preference
  const storedTheme = localStorage.getItem('theme');
  const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const initialTheme = (storedTheme as 'light' | 'dark') || (systemPrefersDark ? 'dark' : 'light');

  theme.set(initialTheme);

  const storedScheme = localStorage.getItem('colorScheme');
  colorScheme.set(isColorScheme(storedScheme) ? storedScheme : DEFAULT_COLOR_SCHEME);
});

$effect(() => {
  localStorage.setItem('theme', $theme);
});

$effect(() => {
  localStorage.setItem('colorScheme', $colorScheme);
});
</script>

{@render children()}
