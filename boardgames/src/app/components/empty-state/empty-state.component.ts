import { Component, input } from '@angular/core';

/**
 * Friendly message shown instead of a blank screen when a list has no items.
 * e.g. <app-empty-state title="No games yet!" message="Tap 'Add game' above!" />
 */
@Component({
  selector: 'app-empty-state',
  templateUrl: './empty-state.component.html',
  styleUrls: ['./empty-state.component.scss'],
})
export class EmptyStateComponent {
  readonly title = input.required<string>();
  readonly message = input<string>();
}
