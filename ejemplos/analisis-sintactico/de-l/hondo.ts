// node hondo.ts cuántos …   una `p` dentro de tantos paréntesis, por niveles
import { llamadas, porNiveles } from './niveles.ts';

for (const cuantos of process.argv.slice(2).map(Number)) {
  const texto = `${'('.repeat(cuantos)}p${')'.repeat(cuantos)}`;
  try {
    porNiveles(texto);
    console.log(`${cuantos} paréntesis: ${llamadas.length} llamadas a la vez`);
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    console.log(`${cuantos} paréntesis: ${error.message}`);
  }
}
