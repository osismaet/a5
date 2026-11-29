import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GameFormPage } from './game-form.page';

describe('GameFormPage', () => {
  let component: GameFormPage;
  let fixture: ComponentFixture<GameFormPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(GameFormPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
