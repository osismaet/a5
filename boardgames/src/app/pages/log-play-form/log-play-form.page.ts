import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';

@Component({
  selector: 'app-log-play-form',
  templateUrl: './log-play-form.page.html',
  styleUrls: ['./log-play-form.page.scss'],
  imports: [IonContent, IonHeader, IonTitle, IonToolbar, CommonModule, FormsModule],
})
export class LogPlayFormPage implements OnInit {
  constructor() {}

  ngOnInit() {}
}
