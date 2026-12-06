import { Injectable, signal } from '@angular/core';
import moment from 'moment';
import 'moment/locale/pl';
import { EN, TranslationKey } from './en';
import { PL, PL_BACKEND } from './pl';

export type Lang = 'pl' | 'en';

const STORAGE_KEY = 'lang';
const DICTIONARIES: Record<Lang, Record<TranslationKey, string>> = { en: EN, pl: PL };

/** the UI language (Polish or English), kept in localStorage */
@Injectable({ providedIn: 'root' })
export class I18nService {
  readonly lang = signal<Lang>(this.initialLang());

  constructor() {
    this.apply(this.lang());
  }

  setLang(lang: Lang) {
    this.lang.set(lang);
    localStorage.setItem(STORAGE_KEY, lang);
    this.apply(lang);
  }

  /**
   * the text for a key; {name} placeholders are filled from params (numbers in the language's
   * format, so 4,5 in Polish), plural forms are picked by params.n
   */
  t(key: TranslationKey, params: Record<string, string | number> = {}): string {
    let text = DICTIONARIES[this.lang()][key] ?? EN[key] ?? key;
    if (text.includes('|')) text = this.plural(text, Number(params['n'] ?? 0));
    return text.replace(/\{(\w+)\}/g, (match, name) => {
      if (!(name in params)) return match;
      const value = params[name];
      return typeof value === 'number' ? value.toLocaleString(this.lang()) : String(value);
    });
  }

  /** backend messages come in English; known ones are shown in Polish too */
  backend(message: string): string {
    return this.lang() === 'pl' ? PL_BACKEND[message] ?? message : message;
  }

  /** "one|other" in English, "one|few|many" in Polish */
  private plural(text: string, n: number): string {
    const forms = text.split('|');
    const rule = new Intl.PluralRules(this.lang()).select(n);
    const index = rule === 'one' ? 0 : rule === 'few' ? 1 : forms.length - 1;
    return forms[Math.min(index, forms.length - 1)];
  }

  private initialLang(): Lang {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'pl' || saved === 'en') return saved;
    return navigator.language?.toLowerCase().startsWith('pl') ? 'pl' : 'en';
  }

  private apply(lang: Lang) {
    document.documentElement.lang = lang;
    moment.locale(lang);
  }
}
