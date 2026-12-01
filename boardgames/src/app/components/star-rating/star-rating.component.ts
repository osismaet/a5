import { Component, computed, ElementRef, inject, input, model } from '@angular/core';
import { IonIcon } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { star, starOutline } from 'ionicons/icons';

/**
 * A 1-5 star rating that works two ways:
 *
 *  - Display:  <app-star-rating [value]="game.rating" [readOnly]="true" [showLabel]="true" />
 *  - Editable: <app-star-rating [(value)]="rating" />   (two-way bound, 0 = not rated)
 *
 */
@Component({
  selector: 'app-star-rating',
  templateUrl: './star-rating.component.html',
  styleUrls: ['./star-rating.component.scss'],
  imports: [IonIcon],
})
export class StarRatingComponent {
  /** 0 = not rated, otherwise 1-5. Two-way bindable with [(value)]. */
  readonly value = model(0);

  /** Display only: smaller stars, not tappable. */
  readonly readOnly = input(false);

  /** Read-only only: also show "4/5 stars" as text next to the stars. */
  readonly showLabel = input(false);

  /** Name announced for the editable radio group. */
  readonly groupLabel = input('Rating');

  readonly stars = [1, 2, 3, 4, 5];

  readonly summary = computed(() =>
    this.value() > 0 ? `${this.value()} out of 5 stars` : 'Not rated'
  );

  readonly shortLabel = computed(() => (this.value() > 0 ? `${this.value()}/5 stars` : 'Not rated'));

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  constructor() {
    addIcons({ star, starOutline });
  }

  /** Only one star is in the tab order: the selected one, or the first if none. */
  tabIndexFor(n: number): number {
    const selected = this.value();
    return n === (selected || 1) ? 0 : -1;
  }

  pick(n: number): void {
    this.value.set(this.value() === n ? 0 : n);
  }

  onKeydown(event: KeyboardEvent): void {
    const current = this.value();
    let next: number | null = null;

    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowUp':
        next = Math.min(5, current + 1);
        break;
      case 'ArrowLeft':
      case 'ArrowDown':
        next = Math.max(1, current - 1);
        break;
      case 'Home':
        next = 1;
        break;
      case 'End':
        next = 5;
        break;
      case 'Delete':
      case 'Backspace':
        next = 0;
        break;
    }

    if (next === null) return;
    event.preventDefault();
    this.value.set(next);

    // keep keyboard focus on the star that is now in the tab order
    queueMicrotask(() => {
      const buttons = this.host.nativeElement.querySelectorAll<HTMLButtonElement>('button');
      buttons[(next || 1) - 1]?.focus();
    });
  }
}
