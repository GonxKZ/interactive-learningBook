/**
 * Todos los estados a los que pueden llegar tres núcleos y dos líneas, en los cuatro protocolos.
 *
 * Los valores crecen sin fin, así que de cada dato se guarda solo si es el último que se escribió. Con eso el
 * número de estados es finito y se recorren todos, también los que hay a mitad de una petición. En todos se
 * exigen los invariantes de la mesa.
 */
import { describe, expect, it } from 'vitest';
import { invariantes } from '#dominio/laboratorios/lab02/coherencia/invariantes.ts';
import { motorDeCoherencia } from '#dominio/laboratorios/lab02/coherencia/motor.ts';
import { crearSistema, empezar, entregar } from '#dominio/laboratorios/lab02/coherencia/protocolo.ts';
import { PROTOCOLOS } from '#dominio/laboratorios/lab02/coherencia/tabla.ts';
import type { Protocolo } from '#dominio/laboratorios/lab02/coherencia/tabla.ts';
import type {
  Configuracion,
  Dato,
  Estado,
  Operacion,
  Sistema,
} from '#dominio/laboratorios/lab02/coherencia/tipos.ts';

const NUCLEOS = [0, 1, 2];
const LINEAS = [0, 1];

const configurar = (protocolo: Protocolo): Configuracion => ({
  protocolo,
  variables: LINEAS.map((linea) => ({ nombre: `v${linea}`, byte: 64 * linea })),
  programas: NUCLEOS.map(() => []),
  turnos: [],
  ritmo: 'mensaje',
});

/** Lo que distingue a un estado de otro, sin valores ni cuentas. */
function clave({ copias, memoria, vigente, mensajes, enCurso }: Sistema): string {
  const reciente = (datos: readonly Dato[] | null, linea: number): string => {
    if (datos === null) return '-';
    return datos[0]?.version === vigente[linea]?.version ? '=' : 'x';
  };
  return JSON.stringify([
    copias.map((suyas) => suyas.map(({ estado, datos }, linea) => estado + reciente(datos, linea)).join('')),
    memoria.map(({ apunte, dueno, lectores, datos }, linea) => [
      apunte,
      dueno,
      lectores.join(''),
      reciente(datos, linea),
    ]),
    mensajes.map(({ clase, de, para, linea, datos, acuses, exclusiva }) => [
      clase,
      de,
      para,
      linea,
      reciente(datos, linea),
      acuses,
      exclusiva,
    ]),
    enCurso === null
      ? null
      : [
          enCurso.nucleo,
          enCurso.operacion.tipo,
          enCurso.linea,
          enCurso.contestada,
          enCurso.acuses,
          enCurso.exclusiva,
          reciente(enCurso.datos, enCurso.linea),
        ],
  ]);
}

function recorrer(protocolo: Protocolo) {
  const configuracion = configurar(protocolo);
  const plantilla = motorDeCoherencia.iniciar(configuracion);
  const operaciones = LINEAS.flatMap((variable): readonly Operacion[] => [
    { tipo: 'leer', variable },
    { tipo: 'escribir', variable, valor: 1 },
    { tipo: 'echar', variable },
  ]);
  const inicio = crearSistema(configuracion);
  const vistos = new Map([[clave(inicio), inicio]]);
  const pendientes = [inicio];
  const rotos = new Set<string>();
  const combinaciones = new Set<string>();
  for (let sistema = pendientes.pop(); sistema !== undefined; sistema = pendientes.pop()) {
    const actual = sistema;
    const estado: Estado = { ...plantilla, sistema: actual };
    for (const { nombre, seCumple } of invariantes) {
      if (!seCumple(estado)) rotos.add(`${nombre}: ${clave(actual)}`);
    }
    if (actual.enCurso === null) {
      for (const linea of LINEAS) {
        combinaciones.add(
          actual.copias
            .map((suyas) => suyas[linea]?.estado ?? '?')
            .sort()
            .join(''),
        );
      }
    }
    const siguientes =
      actual.enCurso === null
        ? NUCLEOS.flatMap((nucleo) =>
            operaciones.map((operacion) => empezar(configuracion, actual, nucleo, operacion).sistema),
          )
        : [entregar(configuracion, actual).sistema];
    for (const otro of siguientes) {
      const suya = clave(otro);
      if (vistos.has(suya)) continue;
      vistos.set(suya, otro);
      pendientes.push(otro);
    }
  }
  return { estados: vistos.size, rotos: [...rotos], combinaciones: [...combinaciones].sort() };
}

describe('tres núcleos y dos líneas, recorridos enteros', () => {
  /** Los estados que pueden tener a la vez las tres copias de una línea, según la figura 6.4 y §6.4.1 del libro. */
  const SE_PUEDE: Readonly<Record<Protocolo, readonly string[]>> = {
    msi: ['III', 'IIM', 'IIS', 'ISS', 'SSS'],
    mesi: ['EII', 'III', 'IIM', 'IIS', 'ISS', 'SSS'],
    moesi: ['EII', 'III', 'IIM', 'IIO', 'IIS', 'IOS', 'ISS', 'OSS', 'SSS'],
    directorio: ['EII', 'III', 'IIM', 'IIS', 'ISS', 'SSS'],
  };

  it.each(PROTOCOLOS)(
    '%s: se cumplen todos los invariantes, también a mitad de una petición',
    { timeout: 60_000 },
    (protocolo) => {
      const { estados, rotos, combinaciones } = recorrer(protocolo);
      expect(rotos).toEqual([]);
      expect(combinaciones).toEqual(SE_PUEDE[protocolo]);
      expect(estados).toMatchSnapshot();
    },
  );
});
