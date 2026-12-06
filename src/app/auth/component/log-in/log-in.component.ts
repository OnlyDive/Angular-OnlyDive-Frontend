import { Component, OnInit, inject } from '@angular/core';
import { TranslatePipe } from '../../../i18n/translate.pipe';
import { I18nService } from '../../../i18n/i18n.service';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MessageComponent } from '../../../component/message/message.component';
import { MessageInfo } from '../../../component/message/MessageInfo';
import { LogInDto } from '../../../interface/LogInDto';
import { AuthService } from '../../service/auth.service';
import { ErrorsService } from '../../../error/errors.service';

@Component({
  selector: 'app-log-in',
  standalone: true,
  imports: [FormsModule, MessageComponent, RouterLink, TranslatePipe],
  templateUrl: './log-in.component.html',
  styleUrl: './log-in.component.css'
})
export class LogInComponent implements OnInit {
  protected i18n = inject(I18nService);
  showPassword = false;
  readonly eyeIcon = 'M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5ZM12 17a5 5 0 1 1 0-10 5 5 0 0 1 0 10Zm0-8a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z';
  readonly eyeOffIcon = 'M12 7c2.76 0 5 2.24 5 5 0 .65-.13 1.26-.36 1.83l2.92 2.92c1.51-1.26 2.7-2.89 3.43-4.75-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 7.13 11.35 7 12 7ZM2 4.27l2.28 2.28.46.46C3.08 8.3 1.78 10.02 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l.42.42L19.73 22 21 20.73 3.27 3 2 4.27ZM7.53 9.8l1.55 1.55c-.05.21-.08.43-.08.65 0 1.66 1.34 3 3 3 .22 0 .44-.03.65-.08l1.55 1.55c-.67.33-1.41.53-2.2.53-2.76 0-5-2.24-5-5 0-.79.2-1.53.53-2.2Zm4.31-.78 3.15 3.15.02-.16c0-1.66-1.34-3-3-3l-.17.01Z';
  logInRequest: LogInDto = { username: '', password: '' };
  messageInfo: MessageInfo = MessageComponent.success();
  loading = false;

  constructor(private router: Router, private authService: AuthService, private errorsService: ErrorsService) {}

  ngOnInit() {
    // message left by sign up / account verification before redirecting here
    const text = sessionStorage.getItem('redirectionLogInText');
    if (text) {
      // the text is a translation key
      this.messageInfo = MessageComponent.success(this.i18n.t(text as any));
      sessionStorage.removeItem('redirectionLogIn');
      sessionStorage.removeItem('redirectionLogInText');
    }
  }

  onSubmit() {
    if (!this.logInRequest.username || !this.logInRequest.password) {
      this.messageInfo = MessageComponent.error(this.i18n.t('login.missing'));
      return;
    }
    this.loading = true;
    this.authService.logIn(this.logInRequest).subscribe({
      next: (v) => {
        this.authService.saveJWT(v);
        this.router.navigate(['/']);
      },
      error: (e) => {
        this.loading = false;
        this.messageInfo = this.errorsService.getResponseErrors(e)[1];
      }
    });
  }
}
