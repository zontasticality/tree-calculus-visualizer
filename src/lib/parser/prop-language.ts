import { LRLanguage, LanguageSupport } from '@codemirror/language';
import { parser } from './propositional.grammar';

export const propLanguage = LRLanguage.define({
  parser,
  languageData: {
    closeBrackets: { brackets: ['('] }
  }
});

export function propLanguageSupport() {
  return new LanguageSupport(propLanguage);
}
