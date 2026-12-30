import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import appConfig from '../config/app.json'
import nl from './locales/nl.json'

/**
 * All interface text lives in ./locales/<code>.json. To add a language: copy nl.json to en.json,
 * translate the values, and add it to `resources` below. See README "Een taal toevoegen".
 */
export const resources = {
  nl: { translation: nl },
} as const

export const supportedLanguages = Object.keys(resources)

function pickLanguage(): string {
  for (const lang of navigator.languages ?? [navigator.language]) {
    const code = lang.slice(0, 2).toLowerCase()
    if (supportedLanguages.includes(code)) return code
  }
  return appConfig.lang
}

void i18n.use(initReactI18next).init({
  resources,
  lng: pickLanguage(),
  fallbackLng: appConfig.lang,
  interpolation: { escapeValue: false },
  returnNull: false,
})

i18n.on('languageChanged', (lng) => document.documentElement.setAttribute('lang', lng))
document.documentElement.setAttribute('lang', i18n.language)

export default i18n
