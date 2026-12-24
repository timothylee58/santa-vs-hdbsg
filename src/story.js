export const DEFAULT_ROOM = 'pangsapuri-seri-kl';
export const ROUND_SECONDS = 12;
export const ENDINGS = {
  waiting: ['Santa tersangkut dekat flat!', 'Tak ada cerobong. Macam mana Santa nak hantar parcel ke tingkat lapan?'],
  round: ['Santa tunggu arahan korang', 'Pilih lif atau ampaian sebelum masa tamat.'],
  empty: ['Tak ada siapa undi', 'Santa tinggal parcel di lobi pangsapuri. Esok baru cuba lagi.'],
  tie: ['Santa terpaksa naik tangga', 'Lif rosak. Lapan tingkat, satu parcel, Santa dah pancit.'],
  lift: ['Adoi, salah tingkat!', 'Lif berhenti tiap tingkat. Makcik tingkat lapan ambil parcel dulu.'],
  pole: ['Parcel tersangkut di ampaian!', 'Sekali parcel jatuh bersama seluar pendek jiran!']
};
export const STAMPS = {
  lift: 'DIAMBIL MAKCIK: TINGKAT 8',
  pole: 'TERSANGKUT DI AMPAIAN JIRAN',
  tie: 'LIF ROSAK · GUNA TANGGA',
  empty: 'DITINGGAL DI LOBI'
};
export function readRoom(value) {
  return typeof value === 'string' && /^[a-z0-9-]{1,32}$/.test(value) ? value : DEFAULT_ROOM;
}
export function leadingRoute(lift, pole) {
  if (lift === 0 && pole === 0) return 'empty';
  if (lift === pole) return 'tie';
  return lift > pole ? 'lift' : 'pole';
}
// Where a round stands from this screen's point of view. 'closing' = deadline passed, server hasn't written the outcome yet.
export function roundPhase(round, now) {
  if (!round) return 'none';
  if (round.outcome) return 'closed';
  return new Date(round.ends_at).getTime() > now ? 'open' : 'closing';
}
