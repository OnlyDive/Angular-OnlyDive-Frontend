import { Component, OnInit } from '@angular/core';
import { TranslatePipe } from '../../../i18n/translate.pipe';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../service/auth.service';
import { ErrorsService } from '../../../error/errors.service';
import { MessageComponent } from '../../../component/message/message.component';
import { MessageInfo } from '../../../component/message/MessageInfo';

@Component({
  selector: 'app-verify-account',
  standalone: true,
  imports: [FormsModule, MessageComponent, TranslatePipe],
  templateUrl: './verify-account.component.html',
  styleUrl: './verify-account.component.css'
})
export class VerifyAccountComponent implements OnInit {
  verificationToken = '';
  messageInfo: MessageInfo = MessageComponent.error();
  loading = false;

  constructor(private route: ActivatedRoute, private authService: AuthService,
              private router: Router, private errorsService: ErrorsService) {}

  ngOnInit(): void {
    this.verificationToken = this.route.snapshot.paramMap.get('verificationToken') || '';
  }

  onSubmit() {
    this.loading = true;
    this.authService.verifyAccount(this.verificationToken).subscribe({
      next: () => {
        sessionStorage.setItem('redirectionLogIn', 'true');
        sessionStorage.setItem('redirectionLogInText', 'verify.done');
        this.router.navigate(['/logIn']);
      },
      error: (e) => {
        this.loading = false;
        this.messageInfo = this.errorsService.getResponseErrors(e)[1];
      }
    });
  }
}
