import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonIcon, IonRouterLinkWithHref } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { peopleOutline, timeOutline, trophy } from 'ionicons/icons';

import { PlayWithGame } from '../../models/models';
import { formatDate, formatDuration, formatTime } from '../../utils/date-utils';
import { playMinutes } from '../../utils/stats';

/**
 * A tappable summary card for one logged play. Used on the Logs tab and in a
 * game's play history. Tapping opens the play so it can be edited.
 */
@Component({
  selector: 'app-play-card',
  templateUrl: './play-card.component.html',
  styleUrls: ['./play-card.component.scss'],
  imports: [RouterLink, IonRouterLinkWithHref, IonIcon],
})
export class PlayCardComponent {
  readonly play = input.required<PlayWithGame>();

  /**
   * Logs tab: show the game's name as the title, with the date on the right.
   * Game history: turn this off and the date becomes the title.
   */
  readonly showGameName = input(true);

  readonly dateLabel = computed(() => formatDate(this.play().date));

  readonly playersLabel = computed(() => {
    const n = this.play().players.length;
    return `${n} ${n === 1 ? 'player' : 'players'}`;
  });

  /** "31 min (6:56 AM - 7:27 AM)" */
  readonly timeLabel = computed(() => {
    const p = this.play();
    return `${formatDuration(playMinutes(p))} (${formatTime(p.startTime)} - ${formatTime(p.endTime)})`;
  });

  readonly winnersLabel = computed(() => this.play().winners.join(', '));

  constructor() {
    addIcons({ peopleOutline, timeOutline, trophy });
  }
}
