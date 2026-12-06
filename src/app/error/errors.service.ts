import { Injectable, inject } from '@angular/core';
import { I18nService } from '../i18n/i18n.service';

import { MessageInfo } from '../component/message/MessageInfo';

@Injectable({
  providedIn: 'root'
})
export class ErrorsService {

  private i18n = inject(I18nService);

  constructor() { }

  getResponseErrors(e:any): [string, MessageInfo] {
    console.log(e);

    // the backend sends {"errors": [...]}, as a string for text requests and as an object for JSON ones
    let errors: string[] | undefined;
    try {
      const body = typeof e.error === 'string' ? JSON.parse(e.error) : e.error;
      if (Array.isArray(body?.errors))
        errors = body.errors;
    } catch (ex) {
      console.log(ex);
    }

    let errorText: string;
    if (errors && errors.length > 0)
      errorText = (errors.length == 1 ? "Error: " : "Errors: ") + errors.map(m => this.i18n.backend(m)).join(', ');
    else if (e.status === 0)
      errorText = "Error: " + this.i18n.t('error.server');
    else
      errorText = "Error: " + (e.statusText || this.i18n.t('error.unexpected')) + (e.status ? ` (${e.status})` : "");

    const messageInfo: MessageInfo = {
      type: 'error',
      text: errorText.replace(/^Errors?: /, ''),
      enabled: true
    };

    return [errorText, messageInfo];

  }

}
