import { fc, test as conPropiedades } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { mesaDeProtocolos } from '#dominio/instrumentos/ins-protocolo-de-coherencia/instrumento.ts';
import type {
  Configuracion,
  Estado,
  Suceso,
} from '#dominio/instrumentos/ins-protocolo-de-coherencia/instrumento.ts';
import { PROTOCOLOS } from '#dominio/instrumentos/ins-protocolo-de-coherencia/protocolo.ts';
import type { Acceso } from '#dominio/instrumentos/ins-protocolo-de-coherencia/protocolo.ts';
import { centroDe, curvaDe, hechoDe, partituraDe, sinMensajes, viajesDe } from './geometria.ts';
import { VARIABLES } from './lista-escrita.ts';

const { iniciar, reducir, examinar } = mesaDeProtocolos.motor;

const escena = (id: string): Configuracion => {
  const cual = mesaDeProtocolos.escenarios.find((una) => una.id === id);
  if (cual === undefined) throw new Error(`No está la escena «${id}».`);
  return cual.configuracion;
};

interface Paso {
  readonly antes: Estado;
  readonly luego: Estado;
  readonly sucesos: readonly Suceso[];
}
function pasosDe(
  configuracion: Configuracion,
  accesos: readonly Acceso[] = configuracion.lista,
): readonly Paso[] {
  let antes = iniciar(configuracion);
  return accesos.map((acceso) => {
    const { estado: luego, sucesos } = reducir(antes, acceso);
    const paso = { antes, luego, sucesos };
    antes = luego;
    return paso;
  });
}
const viajesDel = (paso: Paso | undefined, protocolo: string): readonly string[] =>
  paso === undefined
    ? []
    : viajesDe(paso.sucesos, paso.antes)
        .filter(({ desde }) => desde.startsWith(`${protocolo}/`))
        .map(({ desde, hacia, que }) => `${desde} > ${hacia}: ${que}`.replaceAll(`${protocolo}/`, ''));

describe('lo que viaja', () => {
  const pasos = pasosDe(escena('uno-escribe-y-otro-lee'));

  it('la primera vez la línea viene de la memoria', () => {
    expect(viajesDel(pasos[0], 'mesi')).toEqual([
      'nucleo-0/linea-0 > memoria/linea-0: GetM',
      'memoria/linea-0 > nucleo-0/linea-0: a 0',
    ]);
  });

  it('al leer lo que otro ha escrito, MESI pasa por la memoria y MOESI no', () => {
    const pide = 'nucleo-1/linea-0 > nucleo-0/linea-0: GetS';
    const llega = 'nucleo-0/linea-0 > nucleo-1/linea-0: a 1';
    expect(viajesDel(pasos[1], 'mesi')).toEqual([pide, llega, 'nucleo-0/linea-0 > memoria/linea-0: a 1']);
    expect(viajesDel(pasos[1], 'moesi')).toEqual([pide, llega]);
  });

  it('para escribir lo que ya se lee solo hace falta permiso, y no viaja ninguna línea', () => {
    expect(viajesDel(pasos[2], 'msi')).toEqual(['nucleo-0/linea-0 > nucleo-1/linea-0: GetM']);
  });

  it('en E se escribe sin que salga nada', () => {
    const [, segundo] = pasosDe(escena('leer-y-escribir-a-solas'));
    expect(viajesDel(segundo, 'mesi')).toEqual([]);
    // En MSI pide permiso, aunque no haya nadie que lo oiga.
    expect(viajesDel(segundo, 'msi')).toEqual([]);
    const [msi, mesi] = PROTOCOLOS.map((uno) => hechoDe(segundo?.sucesos ?? [], uno)?.hecho);
    expect(msi === undefined ? '' : sinMensajes(msi)).toBeNull();
    expect(mesi === undefined ? '' : sinMensajes(mesi)).toBe('E → M, sin avisar');
  });
});

describe('la partitura', () => {
  const cinco = escena('cinco-accesos');
  const enCorto = ({ antes, luego, sucesos }: Paso): string =>
    partituraDe(cinco.lista, luego, antes, sucesos)
      .map(
        ({ acceso, cuando }) =>
          `${acceso.nucleo}${acceso.clase.charAt(0)}${{ antes: '.', ahora: '!', despues: '' }[cuando]}`,
      )
      .join(' ');

  it('marca el acceso de ahora', () => {
    expect(
      partituraDe(cinco.lista, iniciar(cinco), null, []).every(({ cuando }) => cuando === 'despues'),
    ).toBe(true);
    expect(pasosDe(cinco).map(enCorto).slice(0, 2)).toEqual(['0l! 1l 0e 1l 1e', '0l. 1l! 0e 1l 1e']);
  });

  it('un acceso colado aparece en su sitio y no adelanta la lista', () => {
    const colado: Acceso = { nucleo: 1, clase: 'escribe', variable: 0 };
    const [primero, segundo] = cinco.lista;
    if (primero === undefined || segundo === undefined) throw new Error('Faltan accesos.');
    const pasos = pasosDe(cinco, [primero, colado, segundo]).map(enCorto);
    expect(pasos).toEqual(['0l! 1l 0e 1l 1e', '0l. 1e! 1l 0e 1l 1e', '0l. 1l! 0e 1l 1e']);
  });
});

describe('el carril', () => {
  it('une los centros de las columnas', () => {
    expect(centroDe(0, 1)).toBe(25);
    expect(centroDe('memoria', 1)).toBe(75);
    expect(curvaDe('memoria', 0, 1)).toBe('M75 0V68H25V0');
  });
});

describe('en cualquier lista', () => {
  const accesos = fc.array(
    fc.record({
      nucleo: fc.nat(2),
      clase: fc.constantFrom('lee' as const, 'escribe' as const),
      variable: fc.nat(2),
    }),
    { minLength: 1, maxLength: 12 },
  );

  conPropiedades.prop([accesos])(
    'lo que viaja va entre piezas que están, y lleva los números de quien la manda',
    (lista) => {
      for (const { antes, luego, sucesos } of pasosDe({ nucleos: 3, variables: VARIABLES, lista })) {
        const viajes = viajesDe(sucesos, antes);
        for (const { desde, hacia, que } of viajes) {
          expect(desde).not.toBe(hacia);
          expect(examinar(antes, desde)).not.toBeNull();
          expect(examinar(luego, hacia)).not.toBeNull();
          if (que.startsWith('Get')) continue;
          // «a 1 · b 0» es lo que dice la pieza de quien la manda: «M, a = 1, b = 0».
          expect(examinar(antes, desde)?.valor).toContain(
            que.replaceAll(' · ', ', ').replaceAll(/([a-c]) /gu, '$1 = '),
          );
        }
        for (const [lugar, { totales }] of luego.sistemas.entries()) {
          const previos = antes.sistemas[lugar]?.totales;
          const lineas = viajes.filter(
            ({ desde, que }) =>
              desde.startsWith(`${PROTOCOLOS[lugar] ?? ''}/nucleo`) && !que.startsWith('Get'),
          );
          expect(lineas).toHaveLength(
            totales.entreCaches +
              totales.escriturasEnMemoria -
              (previos?.entreCaches ?? 0) -
              (previos?.escriturasEnMemoria ?? 0),
          );
        }
      }
    },
  );
});
