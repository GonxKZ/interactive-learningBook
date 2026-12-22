/** Las escenas de los envíos en la máquina de juguete: sus planes, lo que contestan y lo que explican. */
import { describe, expect, it } from 'vitest';
import type { Final } from '#dominio/laboratorios/nucleo/motor.ts';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { final } from './_pruebas/historia.ts';
import { JUGUETE, plan } from './_pruebas/juguete.ts';
import { aLaVez, ocupado } from './cuentas.ts';
import { ESCENAS } from './escenas.ts';
import { motorDeEnvios } from './motor.ts';
import type { EstadoDeEnvios } from './simulacion.ts';

/** La máquina de juguete, con tramos de 1 MiB: con los suyos, una copia de 4 MiB no acabaría nunca. */
const motor = motorDeEnvios({ ...JUGUETE, escondida: { ...JUGUETE.escondida, tramo: 2 ** 20 } });

it('cada escena pone el plan que dice', () => {
  expect(
    Object.fromEntries(
      ESCENAS.map((escena) => [
        escena.id,
        [escena.configuracion, ...('comparar' in escena ? [escena.comparar.configuracion] : [])],
      ]),
    ),
  ).toEqual({
    'ir-calcular-volver': [
      {
        memoria: 'fijada',
        bytes: 16777216,
        trozos: 1,
        calculo: 'ligero',
        espera: 'al-final',
        usar: false,
        streams: [1],
      },
    ],
    'mientras-una-calcula': [
      {
        memoria: 'fijada',
        bytes: 16777216,
        trozos: 4,
        calculo: 'pesado',
        espera: 'al-final',
        usar: false,
        streams: [1, 1, 1, 1],
      },
      {
        memoria: 'fijada',
        bytes: 16777216,
        trozos: 4,
        calculo: 'pesado',
        espera: 'al-final',
        usar: false,
        streams: [1, 2, 3, 4],
      },
    ],
    'la-copia-escondida': [
      {
        memoria: 'fijada',
        bytes: 4194304,
        trozos: 1,
        calculo: 'ligero',
        espera: 'al-final',
        usar: false,
        streams: [1],
      },
      {
        memoria: 'paginable',
        bytes: 4194304,
        trozos: 1,
        calculo: 'ligero',
        espera: 'al-final',
        usar: false,
        streams: [1],
      },
    ],
    'trozos-demasiado-pequenos': [
      {
        memoria: 'fijada',
        bytes: 65536,
        trozos: 8,
        calculo: 'ligero',
        espera: 'al-final',
        usar: false,
        streams: [1, 2, 3, 4, 1, 2, 3, 4],
      },
      {
        memoria: 'fijada',
        bytes: 65536,
        trozos: 1,
        calculo: 'ligero',
        espera: 'al-final',
        usar: false,
        streams: [1],
      },
    ],
    'esperar-de-mas': [
      {
        memoria: 'fijada',
        bytes: 16777216,
        trozos: 4,
        calculo: 'pesado',
        espera: 'cada-trozo',
        usar: true,
        streams: [1, 2, 3, 4],
      },
      {
        memoria: 'fijada',
        bytes: 16777216,
        trozos: 4,
        calculo: 'pesado',
        espera: 'por-evento',
        usar: true,
        streams: [1, 2, 3, 4],
      },
    ],
    'usar-antes-de-tiempo': [
      {
        memoria: 'fijada',
        bytes: 16777216,
        trozos: 4,
        calculo: 'pesado',
        espera: 'ninguna',
        usar: true,
        streams: [1, 2, 3, 4],
      },
      {
        memoria: 'fijada',
        bytes: 16777216,
        trozos: 4,
        calculo: 'pesado',
        espera: 'por-evento',
        usar: true,
        streams: [1, 2, 3, 4],
      },
    ],
    libre: [
      {
        memoria: 'fijada',
        bytes: 16777216,
        trozos: 4,
        calculo: 'pesado',
        espera: 'por-evento',
        usar: true,
        streams: [1, 2, 1, 2],
      },
    ],
  });
});

const EXPLICACIONES: Readonly<Record<string, string>> = {
  'ir-calcular-volver':
    'Las cuentas duran 169 µs de 3,54 ms, el 5 %. Subir los datos cuesta 1,68 ms y bajarlos, 1,68 ms: por el bus PCIe caben unos 13 GB cada segundo, y la GPU lee su propia memoria casi veinte veces más deprisa. Cuesta creerlo porque los anuncios hablan de lo rápido que calcula.',
  'mientras-una-calcula':
    'Con un stream tarda 6,78 ms, y con cuatro, 4,21 ms. Los trozos de streams distintos pueden solaparse, pero solo hay tres sitios donde trabajar: un motor que sube, los SM y un motor que baja. Cada uno sigue teniendo que hacer todo lo suyo, así que el total no baja de lo que tarda el más ocupado, 1,89 ms. Durante 413 µs trabajan los tres a la vez.',
  'la-copia-escondida':
    'Con memoria fijada las dos llamadas que copian cuestan 4,0 µs en total. Con la de `malloc`, 1,06 ms. El sistema operativo puede cambiar de sitio las páginas de `malloc`, así que la GPU no puede leerlas por su cuenta: el procesador las copia de MiB en MiB a unos búferes fijados del controlador, y no vuelve hasta que termina. El total apenas cambia, de 898 µs a 1,06 ms. Lo que se pierde es el procesador, que pasa 629 µs copiando. La documentación de CUDA reconoce que el nombre engaña.',
  'trozos-demasiado-pequenos':
    'Entero tarda 30,8 µs; en 8 trozos, 53,8 µs. Cada trozo necesita tres llamadas de unos 2 µs, y mover 8 KiB cuesta casi la mitad que mover 64 KiB, porque buena parte es lo que tarda en arrancar. El procesador pasa 48,0 µs encolando y la GPU va siempre por delante de él. Partir ayuda mientras cada trozo tarde bastante más que las llamadas que lo encolan.',
  'esperar-de-mas':
    'Dos motores a la vez trabajan 0 µs. Cuando el procesador espera al primer trozo, el segundo todavía no está en ninguna cola, y la GPU no puede adelantar lo que no sabe. Los cuatro streams no sirven de nada y el programa tarda 8,45 ms. Con un evento detrás de cada trozo, la GPU lo tiene todo encolado desde el principio y tarda 4,63 ms.',
  'usar-antes-de-tiempo':
    'Habían llegado 0 de 4. Que una llamada vuelva quiere decir que la orden está en la cola, y nada más. Las sumas salen con lo que había antes en esa memoria, y CUDA no da ningún error. Esperar el evento de cada trozo cuesta 421 µs más en total y da el resultado bueno.',
};

it.each(ESCENAS.filter((escena) => 'prediccion' in escena))('$id explica lo que ha pasado', (escena) => {
  const respuesta = responderEscena(motor, escena);
  expect(respuesta !== null && 'explicacion' in respuesta ? respuesta.explicacion : null).toBe(
    EXPLICACIONES[escena.id],
  );
});

/** Un final con lo que haga falta para la pregunta, y nada más. */
const acaba = (estado: EstadoDeEnvios): Final<EstadoDeEnvios> => ({ estado, terminada: true });

type Id = (typeof ESCENAS)[number]['id'];

/** La opción que sale con unos finales puestos a mano. */
function opcion(id: Id, ...estados: readonly EstadoDeEnvios[]): number {
  const escena = ESCENAS.find((una) => una.id === id);
  const [uno, otro] = estados.map(acaba);
  if (escena === undefined || !('prediccion' in escena) || uno === undefined) return Number.NaN;
  const { prediccion } = escena;
  if (prediccion.segun === 'esta-historia') return prediccion.correcta([uno]);
  return prediccion.segun === 'las-dos-historias' && otro !== undefined
    ? prediccion.correcta([uno, otro])
    : Number.NaN;
}

describe('la respuesta sale de los finales', () => {
  const base = final(plan());
  const enTotal = (ahora: number): EstadoDeEnvios => ({ ...base, ahora });

  it('qué parte del tiempo se calcula', () => {
    const cuentas = ocupado(base, 'calculo');
    expect(cuentas).toBeGreaterThan(0);
    expect(
      [1.9, 2, 9, 10, 11].map((veces) => opcion('ir-calcular-volver', enTotal(veces * cuentas))),
    ).toEqual([0, 1, 1, 2, 2]);
  });

  it('cuánto se gana con cuatro streams', () => {
    expect(
      [1000, 910, 900, 360, 350, 250].map((con) =>
        opcion('mientras-una-calcula', enTotal(1000), enTotal(con)),
      ),
    ).toEqual([0, 0, 1, 1, 2, 2]);
  });

  it('si las llamadas que copian vuelven enseguida, contando solo esas', () => {
    const conCopias = (ns: number): EstadoDeEnvios => ({
      ...base,
      ratos: base.programa.map((instruccion, orden) => ({
        que: 'llama',
        orden,
        desde: 100,
        hasta: 100 + (instruccion.tipo === 'encolar' && instruccion.fase !== 'calculo' ? ns / 2 : 9999),
      })),
    });
    expect(opcion('la-copia-escondida', conCopias(100), conCopias(1000))).toBe(0);
    expect(opcion('la-copia-escondida', conCopias(100), conCopias(1002))).toBe(1);
  });

  it('cuál acaba antes', () => {
    expect(
      [890, 900, 1000, 1100, 1110].map((muchos) =>
        opcion('trozos-demasiado-pequenos', enTotal(muchos), enTotal(1000)),
      ),
    ).toEqual([0, 2, 2, 2, 1]);
  });

  it('cuánto trabajan a la vez dos motores', () => {
    const solapados = final(plan({ trozos: 2, streams: [1, 2], bytes: 100_000 }));
    const juntos = aLaVez(solapados, 2);
    expect(juntos).toBeGreaterThan(0);
    const conTotal = (ahora: number): EstadoDeEnvios => ({ ...solapados, ahora });
    expect(
      [1.3, 1.4, 9, 10, 11].map((veces) => opcion('esperar-de-mas', conTotal(veces * juntos), base)),
    ).toEqual([0, 1, 1, 2, 2]);
  });

  it('cuántos resultados habían llegado', () => {
    const conUsos = (...buenos: readonly boolean[]): EstadoDeEnvios => ({
      ...base,
      usos: buenos.map((aTiempo, n) => ({ trozo: n + 1, aTiempo })),
    });
    expect(opcion('usar-antes-de-tiempo', conUsos(true, true), base)).toBe(0);
    expect(opcion('usar-antes-de-tiempo', conUsos(true, false), base)).toBe(1);
    expect(opcion('usar-antes-de-tiempo', conUsos(false, false), base)).toBe(2);
  });
});
