// node compara.ts cuantos [otro-compilador.ts]
import { azarDe, programaAlAzar } from './azar.ts';
import { cargar, cuenta, evaluar, llamar } from './interprete.ts';
import { leer } from './leer.ts';
import { Fallo, Maquina } from './maquina.ts';

const [cuantos = '1000', otro = 'compilador.ts'] = process.argv.slice(2);
const { compila }: typeof import('./compilador.ts') = await import(
  `./${otro}`
);

type Escribe = (linea: string) => void;
type Intento = { ejecuta: () => void; gastado: () => number };

// region: lo-mismo
/** Todo lo que se ve desde fuera al ejecutar un programa. */
function mira(prepara: (escribe: Escribe) => Intento) {
  const mensajes: string[] = [];
  const { ejecuta, gastado } = prepara((linea) => mensajes.push(linea));
  let fallo = 'ninguno';
  try {
    ejecuta();
  } catch (error) {
    if (!(error instanceof Fallo)) throw error;
    const { linea, columna } = error.sitio;
    fallo = `${error.clase} en ${linea}:${columna}`;
  }
  return { mensajes, fallo, gastado: gastado() };
}
// endregion

const conElArbol = (fuente: string) =>
  mira((escribe) => {
    cuenta.escribe = escribe;
    const { declaraciones } = leer(fuente);
    const entorno = cargar(declaraciones, { RADIO: 1, LADO: 100 });
    cuenta.gastado = 0;
    const sitio = { linea: 1, columna: 1 };
    const principal = { clase: 'nombre', nombre: 'principal' } as const;
    const quien = evaluar({ ...principal, sitio }, entorno);
    return {
      ejecuta: () => llamar(quien, [], sitio),
      gastado: () => cuenta.gastado,
    };
  });

const conLaMaquina = (fuente: string) =>
  mira((escribe) => {
    const maquina = new Maquina(compila(leer(fuente)));
    maquina.escribe = escribe;
    maquina.carga();
    return {
      ejecuta: () => maquina.llama('principal'),
      gastado: () => maquina.gastado,
    };
  });

// region: compara
const azar = azarDe(2026);
const fallos = new Map<string, number>();
const distintos: string[] = [];
for (let i = 0; i < Number(cuantos); i++) {
  const fuente = programaAlAzar(azar);
  const arbol = conElArbol(fuente);
  const maquina = conLaMaquina(fuente);
  if (JSON.stringify(arbol) !== JSON.stringify(maquina))
    distintos.push(fuente);
  const [clase = ''] = arbol.fallo.split(' ');
  fallos.set(clase, (fallos.get(clase) ?? 0) + 1);
}
// endregion
console.log(`programas: ${cuantos}, distintos: ${distintos.length}`);
distintos.sort((a, b) => a.length - b.length);
const [corto] = distintos;
if (corto === undefined) {
  for (const [clase, n] of fallos) console.log(`fallo ${clase}: ${n}`);
} else {
  console.log(`\nel más corto de los distintos:\n${corto}`);
  console.log('árbol:  ', conElArbol(corto).mensajes);
  console.log('máquina:', conLaMaquina(corto).mensajes);
}
