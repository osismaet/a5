import { Component, input } from '@angular/core';

/** One big number with a small label, e.g. "41" / "total plays". */
@Component({
  selector: 'app-stat-tile',
  templateUrl: './stat-tile.component.html',
  styleUrls: ['./stat-tile.component.scss'],
})
export class StatTileComponent {
  readonly value = input.required<string | number>();
  readonly label = input.required<string>();
}
