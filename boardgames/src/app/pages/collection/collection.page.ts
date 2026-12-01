import { Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  ActionSheetController,
  IonButton,
  IonContent,
  IonHeader,
  IonIcon,
  IonLabel,
  IonModal,
  IonSegment,
  IonSegmentButton,
  IonToolbar,
  NavController,
  SegmentCustomEvent,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { add, checkmark, chevronDown, optionsOutline, searchOutline } from 'ionicons/icons';

import { EmptyStateComponent } from '../../components/empty-state/empty-state.component';
import { GameCardComponent } from '../../components/game-card/game-card.component';
import { LogPlayFabComponent } from '../../components/log-play-fab/log-play-fab.component';
import { GameService } from '../../services/game.service';
import { PreferencesService } from '../../services/preferences.service';
import {
  applyCollectionView,
  countActiveFilters,
  DEFAULT_FILTERS,
  GameFilters,
  gamesInSegment,
  Segment,
  SORT_OPTIONS,
  SortKey,
} from '../../utils/collection';

/** What gets remembered between visits (the search text is not saved on purpose). */
interface SavedView {
  segment: Segment;
  sort: SortKey;
  filters: GameFilters;
}

const PREFS_KEY = 'collection-view';

@Component({
  selector: 'app-collection',
  templateUrl: './collection.page.html',
  styleUrls: ['./collection.page.scss'],
  imports: [
    EmptyStateComponent,
    GameCardComponent,
    IonButton,
    IonContent,
    IonHeader,
    IonIcon,
    IonLabel,
    IonModal,
    IonSegment,
    IonSegmentButton,
    IonToolbar,
    LogPlayFabComponent,
  ],
})
export class CollectionPage {
  private readonly nav = inject(NavController);
  private readonly actionSheets = inject(ActionSheetController);
  private readonly prefs = inject(PreferencesService);

  /* ---------- What the user has chosen ---------- */
  readonly segment = signal<Segment>('owned');
  readonly sort = signal<SortKey>('name');
  readonly filters = signal<GameFilters>({ ...DEFAULT_FILTERS });
  readonly query = signal('');
  readonly filtersOpen = signal(false);

  /* ---------- Options shown in the filter sheet ---------- */
  readonly playerOptions = [1, 2, 3, 4, 5, 6, 7, 8];
  readonly timeOptions = [
    { value: 30, label: '30 min' },
    { value: 60, label: '1 hr' },
    { value: 90, label: '1.5 hr' },
    { value: 120, label: '2 hr' },
  ];
  readonly complexityOptions = [1, 2, 3, 4, 5];

  /* ---------- Derived from the choices + the database ---------- */
  /** undefined until the database has answered */
  private readonly allGames = toSignal(inject(GameService).games$);
  private readonly prefsLoaded = signal(false);

  /** False until both the database and the saved choices are loaded (avoids a flash of the wrong tab). */
  readonly ready = computed(() => this.prefsLoaded() && this.allGames() !== undefined);

  /** Games in the current tab, before search and filters. Decides which empty state to show. */
  readonly inSegmentCount = computed(() => gamesInSegment(this.allGames() ?? [], this.segment()).length);

  /** What is actually shown. */
  readonly visible = computed(() =>
    applyCollectionView(this.allGames() ?? [], {
      segment: this.segment(),
      query: this.query(),
      filters: this.filters(),
      sort: this.sort(),
    })
  );

  readonly activeFilterCount = computed(() => countActiveFilters(this.filters()));
  readonly sortLabel = computed(() => SORT_OPTIONS.find((o) => o.key === this.sort())?.label ?? '');
  readonly isNarrowedDown = computed(() => this.query().trim() !== '' || this.activeFilterCount() > 0);

  constructor() {
    addIcons({ add, checkmark, chevronDown, optionsOutline, searchOutline });

    void this.restoreSavedView();

    // Remember the tab, sort order and filters whenever they change
    effect(() => {
      const view: SavedView = { segment: this.segment(), sort: this.sort(), filters: this.filters() };
      if (this.prefsLoaded()) void this.prefs.set(PREFS_KEY, view);
    });
  }

  private async restoreSavedView(): Promise<void> {
    const saved = await this.prefs.get<Partial<SavedView>>(PREFS_KEY);

    // Check each saved value, in case it's old or damaged
    if (saved?.segment === 'owned' || saved?.segment === 'wishlist') this.segment.set(saved.segment);
    if (SORT_OPTIONS.some((o) => o.key === saved?.sort)) this.sort.set(saved!.sort as SortKey);
    if (saved?.filters) {
      const f = saved.filters;
      const num = (v: unknown) => (typeof v === 'number' ? v : null);
      this.filters.set({
        players: num(f.players),
        maxMinutes: num(f.maxMinutes),
        maxComplexity: num(f.maxComplexity),
        favoritesOnly: f.favoritesOnly === true,
      });
    }
    this.prefsLoaded.set(true);
  }

  /* ---------- Actions ---------- */
  onSearch(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }

  onSegment(event: SegmentCustomEvent): void {
    const value = event.detail.value;
    if (value === 'owned' || value === 'wishlist') this.segment.set(value);
  }

  async openSort(): Promise<void> {
    const sheet = await this.actionSheets.create({
      header: 'Sort by',
      buttons: [
        ...SORT_OPTIONS.map((o) => ({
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

  patchFilters(changes: Partial<GameFilters>): void {
    this.filters.update((f) => ({ ...f, ...changes }));
  }

  resetFilters(): void {
    this.filters.set({ ...DEFAULT_FILTERS });
  }

  /** "Clear search and filters" button in the no-results state. */
  clearSearchAndFilters(): void {
    this.query.set('');
    this.resetFilters();
  }

  addGame(): void {
    // opens the form on the same tab you are looking at (Owned or Wishlist)
    this.nav.navigateForward('/game/new', { queryParams: { status: this.segment() } });
  }
}
