// node olvidos.ts programa.l: las variables que nadie lee
import { analiza, lee } from './analiza.ts';

const { nombres } = analiza(lee(process.argv[2] ?? ''));

// region: olvidos
const leidas = new Set(
  [...nombres.usos]
    .filter(([nodo]) => nodo.clase === 'nombre')
    .map(([, simbolo]) => simbolo),
);
const cambiadas = new Set(
  [...nombres.usos]
    .filter(([nodo]) => nodo.clase === 'asigna')
    .map(([, simbolo]) => simbolo),
);
for (const simbolo of nombres.declarados.values()) {
  const { nombre, clase, sitio, funcion } = simbolo;
  if (funcion === null || leidas.has(simbolo)) continue;
  if (clase === 'parametro' || clase === 'para') continue;
  const que = cambiadas.has(simbolo)
    ? 'se le dan valores y nadie los lee'
    : 'no se usa';
  console.log(`línea ${sitio?.linea}: «${nombre}» ${que}`);
}
// endregion
