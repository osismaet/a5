import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LogPlayFabComponent } from './log-play-fab.component';

describe('LogPlayFabComponent', () => {
  let component: LogPlayFabComponent;
  let fixture: ComponentFixture<LogPlayFabComponent>;

  beforeEach(() => {
    fixture = TestBed.createComponent(LogPlayFabComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
