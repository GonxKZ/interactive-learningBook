// node prueba.ts cuántas
// Compara lo que dicen los análisis con lo que pasa al ejecutar.
import { VARIABLES, funcionAlAzar, hasta } from './alazar.ts';
import { constantes } from './constantes.ts';
import { definiciones } from './definiciones.ts';
import { cuentaDe, disponibles } from './disponibles.ts';
import { calcula, ejecuta, type Memoria } from './ejecuta.ts';
import { esVariable, type Funcion } from './ir.ts';
import { antesDeCada, type Analisis, type Linea } from './marco.ts';
import { conLista } from './resuelve.ts';
import { tabla } from './tabla.ts';
import { vivas } from './vivas.ts';

const mal = { vivas: 0, definiciones: 0, disponibles: 0, constantes: 0 };
let ejecutadas = 0;

type Paso = { linea: Linea; memoria: Memoria };
const da = ({ operacion, operandos }: Linea, memoria: Memoria) => {
  const [a = 0n, b = 0n] = operandos.map((o) =>
    esVariable(o) ? (memoria.get(o) ?? 0n) : BigInt(o),
  );
  return calcula(operacion, a, b);
};

function comprueba(funcion: Funcion): void {
  const segun = <Hecho>(analisis: Analisis<Hecho>) =>
    antesDeCada(funcion, analisis, conLista(funcion, analisis));
  const dichoDe = {
    vivas: segun(vivas),
    definiciones: segun(definiciones(funcion)),
    disponibles: segun(disponibles(funcion)),
    constantes: segun(constantes(funcion)),
  };
  for (let prueba = 0; prueba < 8; prueba += 1) {
    const pasos: Paso[] = [];
    const mira = (linea: Linea, memoria: Memoria): void => {
      pasos.push({ linea, memoria: new Map(memoria) });
    };
    ejecuta(
      funcion,
      [0, 0, 0, 0].map(() => BigInt(hasta(4) - 1)),
      mira,
      60,
    );
    ejecutadas += pasos.length;

    // Hacia delante: quién escribió cada variable y qué cuentas hay.
    const escrita = new Map<string, string>(
      VARIABLES.map((v) => [v, `${v}@1`]),
    );
    const hechas = new Map<string, { linea: Linea; dio: unknown }>();
    for (const { linea, memoria } of pasos) {
      const { numero, destino } = linea;
      for (const suya of escrita.values())
        if (!dichoDe.definiciones.get(numero)?.has(suya))
          mal.definiciones += 1;
      for (const [variable, vale] of dichoDe.constantes.get(numero) ?? [])
        if (vale !== 'varía' && String(memoria.get(variable)) !== vale)
          mal.constantes += 1;
      for (const cuenta of dichoDe.disponibles.get(numero) ?? []) {
        const antes = hechas.get(cuenta);
        if (!antes || da(antes.linea, memoria) !== antes.dio)
          mal.disponibles += 1;
      }
      const cuenta = cuentaDe(linea);
      if (cuenta !== null)
        hechas.set(cuenta, { linea, dio: da(linea, memoria) });
      if (destino !== null) escrita.set(destino, `${destino}@${numero}`);
    }

    // Hacia atrás: quién se va a leer antes de que lo escriban.
    const espera = new Set<string>();
    for (const { linea } of pasos.toReversed()) {
      if (linea.destino !== null) espera.delete(linea.destino);
      for (const o of linea.operandos) if (esVariable(o)) espera.add(o);
      for (const variable of espera)
        if (!dichoDe.vivas.get(linea.numero)?.has(variable))
          mal.vivas += 1;
    }
  }
}

const [cuantas = '1000'] = process.argv.slice(2);
for (let i = 0; i < Number(cuantas); i += 1) comprueba(funcionAlAzar());
tabla([
  ['funciones al azar', cuantas],
  ['líneas ejecutadas', String(ejecutadas)],
  ...Object.entries(mal).map(([que, n]) => [
    `fallos de ${que}`,
    String(n),
  ]),
]);
