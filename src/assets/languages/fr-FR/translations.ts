import { authI18n } from './pages/auth.i18n';
import { phaseI18n } from './pages/phase.i18n';
import { commonI18n } from './pages/common.i18n';
import { accountI18n } from './pages/account.i18n';
import { landingI18n } from './pages/landing.i18n';
import { puzzlesI18n } from './pages/puzzles.i18n';
import { openingsI18n } from './pages/openings.i18n';
import { dashboardI18n } from './pages/dashboard.i18n';
import { foundationsI18n } from './pages/foundations.i18n';

export default {
  'fr-FR': {
    translation: {
      ...commonI18n,
      ...landingI18n,
      ...authI18n,
      ...accountI18n,
      ...dashboardI18n,
      ...foundationsI18n,
      ...openingsI18n,
      ...phaseI18n,
      ...puzzlesI18n,
    },
  },
};
