import { Component, computed, effect, ElementRef, inject, input, OnInit, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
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
import { close } from 'ionicons/icons';
import { firstValueFrom } from 'rxjs';

import { EmptyStateComponent } from '../../components/empty-state/empty-state.component';
import { StarRatingComponent } from '../../components/star-rating/star-rating.component';
import { GameStatus, NewGame } from '../../models/models';
import { GameService } from '../../services/game.service';
import { closePage } from '../../utils/navigation';

/* ---------- Validators ---------- */

/** A whole number (the number inputs would otherwise accept 2.5). */
const integer: ValidatorFn = (c) =>
  c.value === null || c.value === '' || Number.isInteger(c.value) ? null : { integer: true };

/** Not empty, and not just spaces. */
const notBlank: ValidatorFn = (c) =>
  typeof c.value === 'string' && c.value.trim() === '' ? { required: true } : null;

/** Form-level: the most players can't be fewer than the fewest. */
const maxAtLeastMin: ValidatorFn = (group: AbstractControl): ValidationErrors | null => {
  const min = group.get('minPlayers')?.value;
  const max = group.get('maxPlayers')?.value;
  return typeof min === 'number' && typeof max === 'number' && max < min ? { maxBelowMin: true } : null;
};

type FieldName = 'name' | 'minPlayers' | 'maxPlayers' | 'playTime' | 'complexity' | 'notes';

/** One page for both routes: /game/new (add) and /game/:id/edit (edit). */
@Component({
  selector: 'app-game-form',
  templateUrl: './game-form.page.html',
  styleUrls: ['./game-form.page.scss'],
  imports: [
    EmptyStateComponent,
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonIcon,
    IonToolbar,
    ReactiveFormsModule,
    StarRatingComponent,
  ],
})
export class GameFormPage implements OnInit {
  /** Only set on /game/:id/edit. */
  readonly id = input<string>();
  /** From the query string, /game/new?status=wishlist, to start on the Wishlist option. */
  readonly status = input<string>();

  readonly isEdit = computed(() => this.id() !== undefined);

  private readonly fb = inject(NonNullableFormBuilder);
  private readonly nav = inject(NavController);
  private readonly games = inject(GameService);
  private readonly toasts = inject(ToastController);
  private readonly alerts = inject(AlertController);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** The game being edited (undefined when adding). Lets the name check ignore the game's own name. */
  private readonly editingId = signal<number | undefined>(undefined);
  private readonly allGames = toSignal(this.games.games$);

  readonly submitted = signal(false);
  readonly saving = signal(false);
  readonly loaded = signal(false);
  readonly notFound = signal(false);

  readonly complexityOptions = [1, 2, 3, 4, 5];

  /** No two games may share a name (ignoring capitals and spaces). */
  private readonly uniqueName: ValidatorFn = (c) => {
    const name = String(c.value ?? '').trim().toLowerCase();
    if (!name) return null;
    const clash = (this.allGames() ?? []).some(
      (g) => g.id !== this.editingId() && g.name.trim().toLowerCase() === name
    );
    return clash ? { duplicate: true } : null;
  };

  readonly form = this.fb.group(
    {
      status: this.fb.control<GameStatus>('owned'),
      name: this.fb.control('', [notBlank, Validators.maxLength(60), this.uniqueName]),
      minPlayers: this.fb.control<number | null>(null, [
        Validators.required, Validators.min(1), Validators.max(99), integer,
      ]),
      maxPlayers: this.fb.control<number | null>(null, [
        Validators.required, Validators.min(1), Validators.max(99), integer,
      ]),
      playTime: this.fb.control<number | null>(null, [
        Validators.required, Validators.min(1), Validators.max(999), integer,
      ]),
      complexity: this.fb.control<number | null>(null, [Validators.required]),
      rating: this.fb.control(0),
      notes: this.fb.control('', [Validators.maxLength(300)]),
    },
    { validators: maxAtLeastMin }
  );

  constructor() {
    addIcons({ close });

    // The game list loads a moment after the page opens: re-run the name check when it arrives
    effect(() => {
      this.allGames();
      this.editingId();
      this.form.controls.name.updateValueAndValidity({ emitEvent: false });
    });
  }

  async ngOnInit(): Promise<void> {
    const id = this.id();

    if (id === undefined) {
      if (this.status() === 'wishlist') this.form.controls.status.setValue('wishlist');
      this.loaded.set(true);
      return;
    }

    const game = await firstValueFrom(this.games.game$(Number(id)));
    if (!game) {
      this.notFound.set(true);
    } else {
      this.editingId.set(game.id);
      this.form.patchValue({
        status: game.status,
        name: game.name,
        minPlayers: game.minPlayers,
        maxPlayers: game.maxPlayers,
        playTime: game.playTime,
        complexity: game.complexity,
        rating: game.rating,
        notes: game.notes,
      });
      this.form.markAsPristine();
    }
    this.loaded.set(true);
  }

  /* ---------- Template helpers ---------- */

  readonly isOwned = () => this.form.controls.status.value === 'owned';

  setStatus(status: GameStatus): void {
    this.form.controls.status.setValue(status);
    this.form.markAsDirty();
  }

  setComplexity(level: number): void {
    const c = this.form.controls.complexity;
    c.setValue(level);
    c.markAsTouched();
    c.markAsDirty();
  }

  setRating(rating: number): void {
    this.form.controls.rating.setValue(rating);
    this.form.markAsDirty();
  }

  /** The error message to show under a field, or null. Errors appear after the user leaves the field or tries to save. */
  error(field: FieldName): string | null {
    const c = this.form.controls[field];
    if (!(c.touched || this.submitted())) return null;

    const e = c.errors;
    if (!e) {
      if (field === 'maxPlayers' && this.form.errors?.['maxBelowMin']) {
        return 'The most players can’t be fewer than the fewest.';
      }
      return null;
    }

    switch (field) {
      case 'name':
        if (e['duplicate']) return `You already have a game called “${String(c.value).trim()}”.`;
        if (e['maxlength']) return 'Keep the name to 60 characters or fewer.';
        return 'Enter a game name.';
      case 'minPlayers':
        return e['required'] ? 'Enter the fewest players.' : 'Use a whole number from 1 to 99.';
      case 'maxPlayers':
        return e['required'] ? 'Enter the most players.' : 'Use a whole number from 1 to 99.';
      case 'playTime':
        return e['required'] ? 'Enter how many minutes it takes.' : 'Use a whole number from 1 to 999.';
      case 'complexity':
        return 'Choose a complexity from 1 to 5.';
      case 'notes':
        return 'Keep notes to 300 characters or fewer.';
    }
  }

  /* ---------- Actions ---------- */

  async save(): Promise<void> {
    if (this.saving()) return;

    this.submitted.set(true);
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      await this.focusFirstError();
      return;
    }

    this.saving.set(true);
    const v = this.form.getRawValue();
    const fields = {
      name: v.name.trim(),
      minPlayers: v.minPlayers!,
      maxPlayers: v.maxPlayers!,
      playTime: v.playTime!,
      complexity: v.complexity!,
      status: v.status,
      // a game you don't own yet can't have been played, so it has no rating
      rating: v.status === 'owned' ? v.rating : 0,
      notes: v.notes.trim(),
    };

    const id = this.editingId();
    if (id === undefined) {
      const newGame: NewGame = { ...fields, favorite: false };
      await this.games.add(newGame);
    } else {
      await this.games.update(id, fields); // leaves favorite and play history alone
    }

    // Saved: the form is no longer "dirty", so closing won't ask to discard anything
    this.form.markAsPristine();
    void this.showToast(`${fields.name} ${id === undefined ? 'added' : 'saved'}`);
    this.leave();
  }

  /** The X button. Asks first if there are unsaved changes. */
  async close(): Promise<void> {
    if (!this.form.dirty) {
      this.leave();
      return;
    }
    const alert = await this.alerts.create({
      header: 'Discard changes?',
      message: 'Your changes to this game won’t be saved.',
      buttons: [
        { text: 'Keep editing', role: 'cancel' },
        { text: 'Discard', role: 'destructive', handler: () => this.leave() },
      ],
    });
    await alert.present();
  }

  leave(): void {
    const id = this.id();
    closePage(this.nav, id !== undefined ? `/tabs/games/${id}` : '/tabs/games');
  }

  private async showToast(message: string): Promise<void> {
    const toast = await this.toasts.create({ message, duration: 2200, position: 'top' });
    await toast.present();
  }

  /** Moves the cursor to the first field with a problem, so keyboard and screen reader users land on it. */
  private async focusFirstError(): Promise<void> {
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    const invalid = this.host.nativeElement.querySelector<HTMLElement>('[aria-invalid="true"]');
    const target = invalid?.matches('input, textarea, button') ? invalid : invalid?.querySelector<HTMLElement>('button, input');
    target?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    target?.focus({ preventScroll: true });
  }
}
