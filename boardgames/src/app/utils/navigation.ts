import { NavController } from '@ionic/angular';

/**
 * Closes a full-screen page (the X button on the forms).
 *
 * Normally this goes back to wherever the user came from (Home, Logs, a game's
 * detail page...). If the page was opened directly, for example after refreshing
 * the browser on /game/new, there is nothing to go back to, so it goes to
 * `fallbackUrl` instead.
 */
export function closePage(nav: NavController, fallbackUrl: string): void {
  const navigationId = (history.state as { navigationId?: number } | null)?.navigationId ?? 0;
  if (navigationId > 1) {
    nav.back();
  } else {
    nav.navigateBack(fallbackUrl);
  }
}
