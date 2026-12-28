// node errores.ts programa.l [sin-comodin]
import { analiza, lee } from './analiza.ts';
import { modo } from './tipos.ts';

const [archivo = '', opcion] = process.argv.slice(2);
modo.perdona = opcion !== 'sin-comodin';
const { avisos } = analiza(lee(archivo));
for (const { sitio, mensaje } of avisos)
  console.log(
    `línea ${sitio.linea}, columna ${sitio.columna}: ${mensaje}`,
  );
if (avisos.length > 0) process.exitCode = 1;
else console.log(`${archivo}: ningún error`);
