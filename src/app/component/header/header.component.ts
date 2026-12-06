import { Component, inject } from '@angular/core';
import { TranslatePipe } from '../../i18n/translate.pipe';
import { I18nService } from '../../i18n/i18n.service';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../auth/service/auth.service';
import { UsersService } from '../../people/service/users.service';
import { AvatarComponent } from '../avatar/avatar.component';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, TranslatePipe, AvatarComponent],
  templateUrl: './header.component.html',
  styleUrl: './header.component.css'
})
export class HeaderComponent {
  protected i18n = inject(I18nService);
  isLoggedIn = false;
  username = '';
  menuOpen = false;

  constructor(private authService: AuthService, private router: Router, protected usersService: UsersService) {
    this.refreshUser();
    this.router.events.subscribe(event => {
      if (event instanceof NavigationEnd)
        this.refreshUser();
    });
  }

  private refreshUser() {
    this.isLoggedIn = this.authService.isLoggedIn();
    this.username = this.isLoggedIn ? this.authService.getJWT().user : '';
    this.usersService.loadMyAvatar(this.username);
  }

  closeMenu() {
    this.menuOpen = false;
  }
}
