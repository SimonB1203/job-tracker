import { useSyncExternalStore } from 'react';

// true si la media query CSS correspond (ex. '(min-width: 1024px)'),
// et se met à jour quand la fenêtre est redimensionnée.
export function useMediaQuery(query: string) {
  return useSyncExternalStore(
    (onChange) => {
      const media = window.matchMedia(query);
      media.addEventListener('change', onChange);
      return () => media.removeEventListener('change', onChange);
    },
    () => window.matchMedia(query).matches,
  );
}
