import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonIcon, IonRouterLinkWithHref } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { contrastOutline, heart, peopleOutline, timeOutline } from 'ionicons/icons';

import { GameWithStats } from '../../models/models';
import { formatDate, formatDuration } from '../../utils/date-utils';

/**
 * A tappable summary card for one game. Used on Home (recent games), Collection
 * (all games) and Stats (most played). Tapping opens the game's detail page.
 */
@Component({
  selector: 'app-game-card',
  templateUrl: './game-card.component.html',
  styleUrls: ['./game-card.component.scss'],
  imports: [RouterLink, IonRouterLinkWithHref, IonIcon],
})
export class GameCardComponent {
  readonly game = input.required<GameWithStats>();

  /** Stats tab: also show total time played, e.g. "Played 26 times (5hr 2m)". */
  readonly showTotalTime = input(false);

  readonly playersLabel = computed(() => {
    const { minPlayers, maxPlayers } = this.game();
    if (minPlayers === maxPlayers) return `${minPlayers} ${minPlayers === 1 ? 'player' : 'players'}`;
    return `${minPlayers}-${maxPlayers} players`;
  });

  readonly timeLabel = computed(() => formatDuration(this.game().playTime));

  /** "Played 11 times" / "Played 1 time" / "Not played yet". Hidden for wishlist games. */
  readonly playedLabel = computed(() => {
    const g = this.game();
    if (g.status === 'wishlist') return null;
    if (g.timesPlayed === 0) return 'Not played yet';
    const times = g.timesPlayed === 1 ? '1 time' : `${g.timesPlayed} times`;
    return `Played ${times}`;
  });

  readonly totalTimeLabel = computed(() =>
    this.showTotalTime() && this.game().timesPlayed > 0
      ? `(${formatDuration(this.game().totalMinutes)})`
      : null
  );

  readonly lastPlayedLabel = computed(() => {
    const last = this.game().lastPlayed;
    return last ? `Last played: ${formatDate(last)}` : null;
  });

  constructor() {
    addIcons({ contrastOutline, heart, peopleOutline, timeOutline });
  }
}
