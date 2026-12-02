import { Component, computed, ElementRef, inject, input, OnInit, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, ValidatorFn, Validators } from '@angular/forms';
import {
  AlertController,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonToolbar,
  NavController,
  ToastController,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { close, trashOutline } from 'ionicons/icons';
import { firstValueFrom } from 'rxjs';

import { EmptyStateComponent } from '../../components/empty-state/empty-state.component';
import { Game, NewPlay } from '../../models/models';
import { GameService } from '../../services/game.service';
import { PlayService } from '../../services/play.service';
import { formatDuration, minutesBetween, toHHmm, todayISO } from '../../utils/date-utils';
import { closePage } from '../../utils/navigation';

/** The chosen date can't be in the future. */
const notInFuture: ValidatorFn = (c) =>
  typeof c.value === 'string' && c.value > todayISO() ? { future: true } : null;

type FieldName = 'gameId' | 'date' | 'endTime' | 'notes';

const MAX_PLAYERS = 20;
const MAX_NAME_LENGTH = 30;

/** 'HH:mm' minus some minutes (wraps past midnight). */
function minusMinutes(time: string, minutes: number): string {
  const [h, m] = time.split(':').map(Number);
  const total = (((h * 60 + m - minutes) % 1440) + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

/** One page for both routes: /log-play (new play) and /log-play/:id/edit (edit a play). */
@Component({
  selector: 'app-log-play-form',
  templateUrl: './log-play-form.page.html',
  styleUrls: ['./log-play-form.page.scss'],
  imports: [
    EmptyStateComponent,
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonIcon,
    IonToolbar,
    ReactiveFormsModule,
  ],
})
export class LogPlayFormPage implements OnInit {
  /** Only set on /log-play/:id/edit. */
  readonly id = input<string>();

  /** From the query string, /log-play?gameId=3, to preselect a game. */
  readonly gameId = input<string>();

  readonly isEdit = computed(() => this.id() !== undefined);

  private readonly fb = inject(NonNullableFormBuilder);
  private readonly nav = inject(NavController);
  private readonly games = inject(GameService);
  private readonly plays = inject(PlayService);
  private readonly toasts = inject(ToastController);
  private readonly alerts = inject(AlertController);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Games you can pick: the ones you own (plus this play's game when editing). */
  readonly gameOptions = signal<Game[]>([]);
  readonly loaded = signal(false);
  readonly notFound = signal(false);
  readonly submitted = signal(false);
  readonly saving = signal(false);

  /** Players and winners are lists, so they live outside the form group. */
  readonly players = signal<string[]>([]);
  readonly winners = signal<string[]>([]);
  readonly playerText = signal('');
  private readonly listsChanged = signal(false);
  private startEdited = false;

  /** Names from past plays, offered as one-tap suggestions. */
  private readonly pastNames = toSignal(this.plays.playerNames$, { initialValue: [] as string[] });

  readonly suggestions = computed(() => {
    const typed = this.playerText().trim().toLowerCase();
    const taken = new Set(this.players().map((p) => p.toLowerCase()));
    return this.pastNames()
      .filter((n) => !taken.has(n.toLowerCase()) && n.toLowerCase().includes(typed))
      .slice(0, 8);
  });

  readonly form = this.fb.group({
    gameId: this.fb.control<number | null>(null, [Validators.required]),
    date: this.fb.control(todayISO(), [Validators.required, notInFuture]),
    startTime: this.fb.control(toHHmm(new Date(Date.now() - 60 * 60000)), [Validators.required]),
    endTime: this.fb.control(toHHmm(), [Validators.required]),
    notes: this.fb.control('', [Validators.maxLength(300)]),
  });

  private readonly formValue = toSignal(this.form.valueChanges, { initialValue: this.form.getRawValue() });

  /** Shown live under the time boxes: "Duration: 1hr 5m". */
  readonly durationLabel = computed(() => {
    const v = this.formValue();
    if (!v.startTime || !v.endTime) return '';
    return `Duration: ${formatDuration(minutesBetween(v.startTime, v.endTime))}`;
  });

  readonly today = todayISO();

  constructor() {
    addIcons({ close, trashOutline });
  }

  async ngOnInit(): Promise<void> {
    const allGames = await firstValueFrom(this.games.games$);
    const owned = allGames.filter((g) => g.status === 'owned');
    const id = this.id();

    if (id === undefined) {
      this.gameOptions.set(sortByName(owned));
      const wanted = Number(this.gameId());
      const preselect = owned.find((g) => g.id === wanted);
      if (preselect) this.chooseGame(preselect.id!);
      this.loaded.set(true);
      return;
    }

    const play = await firstValueFrom(this.plays.play$(Number(id)));
    if (!play) {
      this.notFound.set(true);
    } else {
      const options = allGames.filter((g) => g.status === 'owned' || g.id === play.gameId);
      this.gameOptions.set(sortByName(options));
      this.startEdited = true;
      this.form.patchValue({
        gameId: play.gameId,
        date: play.date,
        startTime: play.startTime,
        endTime: play.endTime,
        notes: play.notes,
      });
      this.players.set([...play.players]);
      this.winners.set([...play.winners]);
      this.form.markAsPristine();
    }
    this.loaded.set(true);
  }

  /* ---------- Template helpers ---------- */

  get hasUnsavedChanges(): boolean {
    return this.form.dirty || this.listsChanged() || this.playerText().trim() !== '';
  }

  /** The chosen game, picked from the list. */
  onGameChange(): void {
    const id = this.form.controls.gameId.value;
    if (id !== null) this.chooseGame(id, true);
  }

  private chooseGame(id: number, fromUser = false): void {
    this.form.controls.gameId.setValue(id);
    // For a new play, guess the start time from the game's usual length
    const game = this.gameOptions().find((g) => g.id === id);
    if (game && !this.isEdit() && !this.startEdited) {
      this.form.controls.startTime.setValue(minusMinutes(this.form.controls.endTime.value, game.playTime));
    }
    if (fromUser) this.form.markAsDirty();
  }

  onStartInput(): void {
    this.startEdited = true;
  }

  error(field: FieldName): string | null {
    const c = this.form.controls[field];
    if (!(c.touched || this.submitted())) return null;
    const e = c.errors;
    switch (field) {
      case 'gameId':
        return e ? 'Choose a game.' : null;
      case 'date':
        if (!e) return null;
        return e['future'] ? 'Choose today or an earlier date.' : 'Choose a date.';
      case 'endTime':
        if (e) return 'Enter both times.';
        return this.sameTime() ? 'The start and end times are the same.' : null;
      case 'notes':
        return e ? 'Keep notes to 300 characters or fewer.' : null;
    }
  }

  private sameTime(): boolean {
    const { startTime, endTime } = this.form.getRawValue();
    return !!startTime && startTime === endTime;
  }

  /** Players: shown after the user leaves the box or tries to save with nobody added. */
  readonly playersError = computed(() => {
    if (!this.submitted() || this.players().length > 0 || this.playerText().trim() !== '') return null;
    return 'Add at least one player.';
  });

  /* ---------- Players and winners ---------- */

  onPlayerInput(event: Event): void {
    this.playerText.set((event.target as HTMLInputElement).value);
  }

  /** Enter in the player box adds the player instead of submitting the form. */
  onPlayerEnter(event: Event): void {
    event.preventDefault();
    this.addPlayer(this.playerText());
  }

  addPlayer(raw: string): void {
    const name = raw.trim().replace(/\s+/g, ' ').slice(0, MAX_NAME_LENGTH);
    this.playerText.set('');
    if (!name) return;
    if (this.players().length >= MAX_PLAYERS) return;
    if (this.players().some((p) => p.toLowerCase() === name.toLowerCase())) return;
    // reuse the capitalisation from earlier plays, e.g. "lauren" -> "Lauren"
    const known = this.pastNames().find((n) => n.toLowerCase() === name.toLowerCase());
    this.players.update((list) => [...list, known ?? name]);
    this.listsChanged.set(true);
  }

  removePlayer(name: string): void {
    this.players.update((list) => list.filter((p) => p !== name));
    this.winners.update((list) => list.filter((w) => w !== name));
    this.listsChanged.set(true);
  }

  toggleWinner(name: string): void {
    this.winners.update((list) => (list.includes(name) ? list.filter((w) => w !== name) : [...list, name]));
    this.listsChanged.set(true);
  }

  /* ---------- Actions ---------- */

  async save(): Promise<void> {
    if (this.saving()) return;

    // A name typed but not yet added still counts
    if (this.playerText().trim()) this.addPlayer(this.playerText());

    this.submitted.set(true);
    this.form.markAllAsTouched();
    if (this.form.invalid || this.sameTime() || this.players().length === 0) {
      await this.focusFirstError();
      return;
    }

    this.saving.set(true);
    const v = this.form.getRawValue();
    const players = this.players();
    const play: NewPlay = {
      gameId: v.gameId!,
      date: v.date,
      startTime: v.startTime,
      endTime: v.endTime,
      players,
      winners: this.winners().filter((w) => players.includes(w)),
      notes: v.notes.trim(),
    };

    const id = this.id();
    if (id === undefined) await this.plays.add(play);
    else await this.plays.update(Number(id), play);

    this.form.markAsPristine();
    this.listsChanged.set(false);
    void this.showToast(id === undefined ? 'Play logged' : 'Play saved');
    this.leave();
  }

  /** The X button. Asks first if there are unsaved changes. */
  async close(): Promise<void> {
    if (!this.hasUnsavedChanges) {
      this.leave();
      return;
    }
    const alert = await this.alerts.create({
      header: 'Discard changes?',
      message: 'This play won’t be saved.',
      buttons: [
        { text: 'Keep editing', role: 'cancel' },
        { text: 'Discard', role: 'destructive', handler: () => this.leave() },
      ],
    });
    await alert.present();
  }

  async confirmDelete(): Promise<void> {
    const alert = await this.alerts.create({
      header: 'Delete this play?',
      message: 'It will be removed from your logs and stats.',
      buttons: [
        { text: 'Cancel', role: 'cancel' },
        { text: 'Delete', role: 'destructive', handler: () => void this.remove() },
      ],
    });
    await alert.present();
  }

private async remove(): Promise<void> {
  const deleted = await this.plays.delete(Number(this.id()));
  this.form.markAsPristine();
  this.listsChanged.set(false);
  this.leave();
  if (!deleted) return;
  await new Promise((resolve) => setTimeout(resolve, 600));
  const toast = await this.toasts.create({
    message: 'Play deleted',
    duration: 6000,
    position: 'bottom',
    positionAnchor: document.querySelector<HTMLElement>('ion-tab-bar') ?? undefined,
    buttons: [{ text: 'Undo', handler: () => void this.plays.restore(deleted) }],
  });
  await toast.present();
}

  leave(): void {
    const gameId = this.gameId();
    closePage(this.nav, gameId ? `/tabs/games/${gameId}` : '/tabs/logs');
  }

  private async showToast(message: string): Promise<void> {
    const toast = await this.toasts.create({ message, duration: 2200, position: 'top' });
    await toast.present();
  }

  private async focusFirstError(): Promise<void> {
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    const target = this.host.nativeElement.querySelector<HTMLElement>('[aria-invalid="true"]');
    target?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    target?.focus({ preventScroll: true });
  }
}

function sortByName(games: Game[]): Game[] {
  return [...games].sort((a, b) => a.name.localeCompare(b.name));
}
