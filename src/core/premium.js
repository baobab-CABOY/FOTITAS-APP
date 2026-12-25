'use strict';
/* PREMIUM: the one list of what will be paid for. During the BETA everything is free (PREMIUM_FREE); nothing is sold and nothing is sent anywhere.
   A feature asks premium.can('hd') before it works, and shows premium.note() next to its switch.
   When Pro exists (docs/ROADMAP.md stage 7: one-time unlock, bought through Apple / Google), only this file changes: PREMIUM_FREE = false and a real premium.owned().
   This check is in the app only: it is a door sign, not a lock. Free printing and the normal (SD) picture never go through it. */
const PREMIUM_FREE = true, PREMIUM = {hd: 'HD pictures'};
const premium = {
  owned: () => false,
  can: k => !(k in PREMIUM) || PREMIUM_FREE || premium.owned(k),
  note: k => (k in PREMIUM ? '⭐ ' + (window.__i18n ? window.__i18n.tr(PREMIUM_FREE ? 'Premium, free during the BETA' : 'Premium') : 'Premium') : ''),
  ask: k => toast(T_('This is part of FOTITAS Premium.'))
};
