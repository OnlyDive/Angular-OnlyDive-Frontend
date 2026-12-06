import { Component, inject } from '@angular/core';
import { TranslatePipe } from '../../../i18n/translate.pipe';
import { I18nService } from '../../../i18n/i18n.service';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../service/auth.service';
import { ErrorsService } from '../../../error/errors.service';
import { SignUpRequest } from '../../../interface/SignUpRequest';
import { MessageComponent } from '../../../component/message/message.component';
import { MessageInfo } from '../../../component/message/MessageInfo';

@Component({
  selector: 'app-sign-up',
  standalone: true,
  imports: [FormsModule, MessageComponent, RouterLink, TranslatePipe],
  templateUrl: './sign-up.component.html',
  styleUrl: './sign-up.component.css'
})
export class SignUpComponent {
  protected i18n = inject(I18nService);
  showPassword = false;
  readonly eyeIcon = 'M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5ZM12 17a5 5 0 1 1 0-10 5 5 0 0 1 0 10Zm0-8a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z';
  readonly eyeOffIcon = 'M12 7c2.76 0 5 2.24 5 5 0 .65-.13 1.26-.36 1.83l2.92 2.92c1.51-1.26 2.7-2.89 3.43-4.75-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 7.13 11.35 7 12 7ZM2 4.27l2.28 2.28.46.46C3.08 8.3 1.78 10.02 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l.42.42L19.73 22 21 20.73 3.27 3 2 4.27ZM7.53 9.8l1.55 1.55c-.05.21-.08.43-.08.65 0 1.66 1.34 3 3 3 .22 0 .44-.03.65-.08l1.55 1.55c-.67.33-1.41.53-2.2.53-2.76 0-5-2.24-5-5 0-.79.2-1.53.53-2.2Zm4.31-.78 3.15 3.15.02-.16c0-1.66-1.34-3-3-3l-.17.01Z';
  repeatPassword = '';
  signUpRequest: SignUpRequest = { email: '', username: '', firstName: '', lastName: '', password: '' };
  messageInfo: MessageInfo = MessageComponent.error();
  loading = false;

  constructor(private errorsService: ErrorsService, private authService: AuthService, private router: Router) {}

  onSubmit() {
    if (this.signUpRequest.password !== this.repeatPassword) {
      this.messageInfo = MessageComponent.error(this.i18n.t('signup.mismatch'));
      return;
    }
    this.loading = true;
    this.authService.signUp(this.signUpRequest).subscribe({
      next: () => {
        sessionStorage.setItem('redirectionLogIn', 'true');
        sessionStorage.setItem('redirectionLogInText', 'signup.created');
        this.router.navigate(['/logIn']);
      },
      error: (e) => {
        this.loading = false;
        this.messageInfo = this.errorsService.getResponseErrors(e)[1];
      }
    });
  }
}
