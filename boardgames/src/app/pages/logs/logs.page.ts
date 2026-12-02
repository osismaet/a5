import { Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  ActionSheetController,
  IonButton,
  IonContent,
  IonHeader,
  IonIcon,
  IonModal,
  IonToolbar,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { checkmark, chevronBack, chevronDown, chevronForward, optionsOutline } from 'ionicons/icons';

import { EmptyStateComponent } from '../../components/empty-state/empty-state.component';
import { LogPlayFabComponent } from '../../components/log-play-fab/log-play-fab.component';
import { PlayCardComponent } from '../../components/play-card/play-card.component';
import { PlayService } from '../../services/play.service';
import { PreferencesService } from '../../services/preferences.service';
import {
  currentMonthKey,
  formatDuration,
  monthKey,
  monthLabel,
  shiftMonth,
} from '../../utils/date-utils';
import {
  applyLogsView,
  countActiveLogFilters,
  DEFAULT_LOG_FILTERS,
  LOG_SORT_OPTIONS,
  LogFilters,
  LogSortKey,
  playsInMonth,
} from '../../utils/logs';
import { playMinutes } from '../../utils/stats';

const PREFS_KEY = 'logs-view';

@Component({
  selector: 'app-logs',
  templateUrl: './logs.page.html',
  styleUrls: ['./logs.page.scss'],
  imports: [
    EmptyStateComponent,
    IonButton,
    IonContent,
    IonHeader,
    IonIcon,
    IonModal,
    IonToolbar,
    LogPlayFabComponent,
    PlayCardComponent,
  ],
})
export class LogsPage {
  private readonly actionSheets = inject(ActionSheetController);
  private readonly prefs = inject(PreferencesService);

  /* ---------- What the user has chosen ---------- */
  readonly month = signal(currentMonthKey());
  readonly sort = signal<LogSortKey>('newest');
  readonly filters = signal<LogFilters>({ ...DEFAULT_LOG_FILTERS });
  readonly filtersOpen = signal(false);
  private readonly prefsLoaded = signal(false);

  /* ---------- Derived ---------- */
  /** undefined until the database has answered */
  private readonly allPlays = toSignal(inject(PlayService).plays$);

  readonly ready = computed(() => this.prefsLoaded() && this.allPlays() !== undefined);
  readonly monthName = computed(() => monthLabel(this.month()));
  readonly isCurrentMonth = computed(() => this.month() >= currentMonthKey());

  /** Oldest month that has a play. You can't browse earlier than this. */
  private readonly earliestMonth = computed(() => {
    const dates = (this.allPlays() ?? []).map((p) => p.date).sort();
    return dates.length ? monthKey(dates[0]) : currentMonthKey();
  });
  readonly isEarliestMonth = computed(() => this.month() <= this.earliestMonth());

  private readonly thisMonth = computed(() => playsInMonth(this.allPlays() ?? [], this.month()));

  readonly visible = computed(() => applyLogsView(this.thisMonth(), this.filters(), this.sort()));

  readonly summary = computed(() => {
    const plays = this.visible();
    const total = plays.reduce((sum, p) => sum + playMinutes(p), 0);
    return `${plays.length} ${plays.length === 1 ? 'play' : 'plays'} · ${formatDuration(total)}`;
  });

  /** Choices in the filter sheet: every game and player that appears in any log. */
  readonly gameChoices = computed(() => {
    const byId = new Map<number, string>();
    for (const p of this.allPlays() ?? []) byId.set(p.gameId, p.gameName);
    return [...byId.entries()]
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  });
  readonly playerChoices = computed(() => {
    const names = new Set<string>();
    for (const p of this.allPlays() ?? []) p.players.forEach((n) => names.add(n));
    return [...names].sort((a, b) => a.localeCompare(b));
  });

  readonly activeFilterCount = computed(() => countActiveLogFilters(this.filters()));
  readonly sortLabel = computed(() => LOG_SORT_OPTIONS.find((o) => o.key === this.sort())?.label ?? '');

  constructor() {
    addIcons({ checkmark, chevronBack, chevronDown, chevronForward, optionsOutline });
    void this.restoreSavedView();

    effect(() => {
      const view = { sort: this.sort(), filters: this.filters() };
      if (this.prefsLoaded()) void this.prefs.set(PREFS_KEY, view);
    });
  }

  private async restoreSavedView(): Promise<void> {
    const saved = await this.prefs.get<{ sort?: string; filters?: Partial<LogFilters> }>(PREFS_KEY);
    const sort = LOG_SORT_OPTIONS.find((o) => o.key === saved?.sort);
    if (sort) this.sort.set(sort.key);
    const f = saved?.filters;
    if (f) {
      this.filters.set({
        gameId: typeof f.gameId === 'number' ? f.gameId : null,
        player: typeof f.player === 'string' ? f.player : null,
      });
    }
    this.prefsLoaded.set(true);
  }

  /* ---------- Actions ---------- */
  changeMonth(delta: number): void {
    const next = shiftMonth(this.month(), delta);
    if (delta > 0 && next > currentMonthKey()) return;
    if (delta < 0 && next < this.earliestMonth()) return;
    this.month.set(next);
  }

  async openSort(): Promise<void> {
    const sheet = await this.actionSheets.create({
      header: 'Sort by',
      buttons: [
        ...LOG_SORT_OPTIONS.map((o) => ({
          text: o.label,
          icon: o.key === this.sort() ? 'checkmark' : undefined,
          handler: () => {
            this.sort.set(o.key);
          },
        })),
        { text: 'Cancel', role: 'cancel' },
      ],
    });
    await sheet.present();
  }

  onGameFilter(event: Event): void {
    const v = (event.target as HTMLSelectElement).value;
    this.filters.update((f) => ({ ...f, gameId: v === '' ? null : Number(v) }));
  }

  onPlayerFilter(event: Event): void {
    const v = (event.target as HTMLSelectElement).value;
    this.filters.update((f) => ({ ...f, player: v === '' ? null : v }));
  }

  resetFilters(): void {
    this.filters.set({ ...DEFAULT_LOG_FILTERS });
  }
}
