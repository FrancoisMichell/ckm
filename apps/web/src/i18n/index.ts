import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import authPtBR from './locales/pt-BR/auth.json';
import commonPtBR from './locales/pt-BR/common.json';

i18n.use(initReactI18next).init({
  lng: 'pt-BR',
  fallbackLng: 'pt-BR',
  defaultNS: 'common',
  ns: ['auth', 'common'],
  resources: {
    'pt-BR': {
      auth: authPtBR,
      common: commonPtBR,
    },
  },
  interpolation: {
    escapeValue: false,
  },
});

export default i18n;
