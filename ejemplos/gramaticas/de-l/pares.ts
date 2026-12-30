// Qué parejas de fichas cambian si se escriben sin espacio en medio.
import { fichasDe, ErrorLexico } from './fichas.ts';

const SIMBOLOS = '-> .. == != <= >= ++ + - * / % < > = ( ) { } , : ; .';
const MUESTRAS = ['si', 'x', '1', '1.5', '"t"', ...SIMBOLOS.split(' ')];

// region: se-pegan
function sePegan(a: string, b: string): string | null {
  try {
    const salen = [...fichasDe(a + b)].map(({ texto }) => texto);
    return salen[0] === a && salen[1] === b ? null : salen.join(' ');
  } catch (error) {
    if (error instanceof ErrorLexico) return 'error';
    throw error;
  }
}
// endregion

for (const a of MUESTRAS) {
  const malas = MUESTRAS.map((b) => ({ b, salen: sePegan(a, b) }))
    .filter(({ salen }) => salen !== null)
    .map(({ b, salen }) => `${a} ${b} → ${salen}`);
  if (malas.length > 0) console.log(malas.join('   '));
}
