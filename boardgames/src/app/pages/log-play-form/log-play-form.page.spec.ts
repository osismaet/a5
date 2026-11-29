import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LogPlayFormPage } from './log-play-form.page';

describe('LogPlayFormPage', () => {
  let component: LogPlayFormPage;
  let fixture: ComponentFixture<LogPlayFormPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(LogPlayFormPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
