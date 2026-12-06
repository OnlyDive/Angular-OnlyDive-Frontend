import { Injectable, signal } from '@angular/core';
import { tap } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { UserResponse } from '../../interface/UserResponse';
import { httpOptionsForJSON } from '../../model/httpOptions';

@Injectable({
  providedIn: 'root'
})
export class UsersService {
  private apiUrl = 'http://localhost:8080/api/v1/users';

  /** the signed-in user's profile photo, for the header; updated when they change it */
  readonly myAvatar = signal<string | null>(null);
  private myAvatarFor = '';

  constructor(private http: HttpClient) {}

  /** loads the signed-in user's profile photo once per user */
  loadMyAvatar(username: string) {
    if (this.myAvatarFor === username) return;
    this.myAvatarFor = username;
    this.myAvatar.set(null);
    if (!username) return;
    this.fetchUser(username).subscribe({ next: u => this.myAvatar.set(u.avatarUuid ?? null), error: () => {} });
  }

  /** the signed-in user's name, bio and licence ('' = no licence) */
  updateMe(profile: { firstName: string; lastName: string; bio: string; licence: string }) {
    return this.http.put<UserResponse>(`${this.apiUrl}/me`, profile, httpOptionsForJSON);
  }

  /** sets (or with null removes) the signed-in user's profile or cover photo */
  setPhoto(kind: 'avatar' | 'cover', imageUuid: string | null) {
    return this.http.put<UserResponse>(`${this.apiUrl}/me/${kind}`, { imageUuid }, httpOptionsForJSON).pipe(
      tap(user => { if (kind === 'avatar') this.myAvatar.set(user.avatarUuid ?? null); })
    );
  }

  fetchUser(username: string) {
    return this.http.get<UserResponse>(`${this.apiUrl}/by-username/${username}`, httpOptionsForJSON);
  }

  getLicences() {
    return this.http.get<string[]>(`${this.apiUrl}/licences`, httpOptionsForJSON);
  }
}
