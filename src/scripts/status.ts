// Sætter "Åbent nu"-teksten på alle elementer med data-tid (kort og forhandlersider).
import { status, danskNu, type TidData } from '../lib/aabent';

export function opdaterStatus() {
  const nu = danskNu();
  for (const el of document.querySelectorAll<HTMLElement>('[data-tid]')) {
    const felt = el.matches('.status') ? el : el.querySelector<HTMLElement>('.status');
    const s = status(JSON.parse(el.dataset.tid!) as TidData, nu);
    el.dataset.nu = s.tilstand;
    if (!felt) continue;
    felt.dataset.tilstand = s.tilstand;
    felt.textContent = (felt.dataset.foran ?? '') + s.tekst;
  }
  // Perioder, der er slut siden sidste build, vises ikke.
  for (const p of document.querySelectorAll<HTMLElement>('.periode[data-til]')) p.hidden = p.dataset.til! < nu.iso;
}
