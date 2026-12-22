/**
 * El motor contra lo que hicieron el procesador y `APFloat`, sin compilador: `contrastar.ts` ejecutó estos
 * mismos casos y guardó en `coma-flotante.json` una huella de cada grupo. Si el motor cambia lo que
 * calcula, alguna huella deja de coincidir.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { decodificar, FORMATOS, masCorto } from '#dominio/laboratorios/lab01/comun/flotante.ts';
import { crearSorteo } from '../comun/sorteo.ts';
import { huella } from '../comun/herramientas.ts';
import {
  grupos,
  gruposDeOrden,
  nombreDelGrupo,
  ordenDelMotor,
  parejasFijas,
  registroDelMotor,
  type Grupo,
} from './casos.ts';

const guardado: unknown = JSON.parse(readFileSync(join(import.meta.dirname, 'coma-flotante.json'), 'utf8'));

function campo(datos: unknown, nombre: string): unknown {
  if (typeof datos !== 'object' || datos === null) throw new Error(`Falta «${nombre}»`);
  return Object.entries(datos).find(([clave]) => clave === nombre)?.[1];
}

const semilla = BigInt(String(campo(guardado, 'semilla')));
const muestras = Number(campo(guardado, 'muestras'));
const huellas = [campo(guardado, 'grupos')].flat().map((grupo) => campo(grupo, 'huella'));

function* registros(grupo: Grupo): Generator<string> {
  for (const pareja of parejasFijas(grupo, semilla, muestras)) yield registroDelMotor(grupo, pareja);
}

describe('la coma flotante del laboratorio hace lo mismo que la máquina', () => {
  it('con los mismos grupos que se contrastaron', () => {
    expect(huellas).toHaveLength(grupos().length);
  });

  it.each(grupos().map((grupo, indice) => [nombreDelGrupo(grupo), grupo, indice] as const))(
    '%s',
    { timeout: 120_000 },
    (_, grupo, indice) => {
      expect(huella(registros(grupo))).toBe(huellas[indice]);
    },
  );
});

describe('comparar dos números', () => {
  it('da lo mismo que `ucomiss`, `ucomisd` y `APFloat`', { timeout: 120_000 }, () => {
    const suyas = campo(campo(guardado, 'comparaciones'), 'grupos');
    const nuestras = gruposDeOrden.map((grupo) =>
      huella(parejasFijas(grupo, semilla, muestras).map((pareja) => ordenDelMotor(grupo, pareja))),
    );
    expect(nuestras).toEqual([suyas].flat().map((grupo) => campo(grupo, 'huella')));
  });
});

describe('el decimal más corto', () => {
  /** Lo que escribe JavaScript, siempre como «1,5 × 10⁻³» para no comparar también el formato. */
  const deJavaScript = (patron: bigint): string => {
    const vista = new DataView(new ArrayBuffer(8));
    vista.setBigUint64(0, patron);
    return vista.getFloat64(0).toExponential().replace('e+', 'e');
  };
  const SUPERINDICES = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  /** Lo nuestro, pasado a la misma forma sin que las cifras pasen por un `number`. */
  const delMotor = (patron: bigint): string => {
    const texto = masCorto(FORMATOS.binary64, patron).replaceAll('\u202F', '').replace('−', '-');
    const [signo = '', sinSigno = ''] = texto.startsWith('-') ? ['-', texto.slice(1)] : ['', texto];
    const [, numero = '1', superindice = '⁰'] = /^(?:([\d,]+) × 10|10)([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)$/u.exec(sinSigno) ?? [
      '',
      sinSigno,
    ];
    const escala = Number(
      superindice.replace('⁻', '-').replace(/[^-]/gu, (cifra) => String(SUPERINDICES.indexOf(cifra))),
    );
    const [entera = '', decimales = ''] = numero.split(',');
    const cifras = `${entera}${decimales}`.replace(/^0+/u, '');
    const exponente = escala + (entera === '0' ? cifras.length - decimales.length : entera.length) - 1;
    const [primera = '', resto = ''] = [cifras.slice(0, 1), cifras.slice(1).replace(/0+$/u, '')];
    return `${signo}${primera}${resto === '' ? '' : `.${resto}`}e${exponente}`;
  };

  it('es el que escribe JavaScript, al azar y en todas las potencias de dos', { timeout: 120_000 }, () => {
    const sorteo = crearSorteo(7n);
    const patrones = [
      ...Array.from({ length: 1000 }, () => sorteo()).filter((patron) => {
        const { clase } = decodificar(FORMATOS.binary64, patron);
        return clase === 'normal' || clase === 'subnormal';
      }),
      ...Array.from({ length: 2046 }, (_, exponente) => BigInt(exponente + 1) << 52n),
      ...Array.from({ length: 52 }, (_, posicion) => 1n << BigInt(posicion)),
      // Del tamaño de los que se escriben a diario, que salen sin potencia de diez.
      ...Array.from({ length: 1000 }, () => (sorteo() >> 12n) | ((1000n + (sorteo() % 60n)) << 52n)),
    ];
    const distintos = patrones.filter((patron) => delMotor(patron) !== deJavaScript(patron));
    expect(distintos.slice(0, 5).map((patron) => [delMotor(patron), deJavaScript(patron)])).toEqual([]);
  });
});
