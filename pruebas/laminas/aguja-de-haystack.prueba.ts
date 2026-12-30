/** Los bytes, las posiciones y el índice tienen que ser los de `almacen.py`, que es lo que se ve en el capítulo. */
import { readFileSync } from 'node:fs';
import { crc32 } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  estadoDelPaso,
  FILAS,
  LA_COPIA,
  montaje,
  REPOSO,
  sitioDe,
} from '../../contenido/laminas/lam-aguja-de-haystack/montaje.ts';
import type { Estado } from '../../contenido/laminas/lam-aguja-de-haystack/montaje.ts';
import {
  DATOS,
  entradaDe,
  FOTOS,
  LA_OCHO,
  LA_SIETE,
  LA_ULTIMA,
  LAS_CUATRO,
} from '../../contenido/laminas/lam-aguja-de-haystack/volumen.ts';
import type { Aguja } from '../../contenido/laminas/lam-aguja-de-haystack/volumen.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';

const DONDE = 'ejemplos/almacenes-de-hiperescala/fotos';
const programa = readFileSync(`${DONDE}/almacen.py`, 'utf8');
const Resultados = z.object({ pasos: z.array(z.object({ salida: z.string() })) });
const salidas = Resultados.parse(JSON.parse(readFileSync(`${DONDE}/resultados.json`, 'utf8')))
  .pasos.map(({ salida }) => salida)
  .join('\n');

/** `aguja(foto, cual, cookie, datos)`, con los datos de `lleno`: el número de la foto repetido. */
function enBytes({ entrada: { foto, cual }, datos, bandera }: Aguja): Buffer {
  const cabeza = Buffer.alloc(29);
  cabeza.write('AGUJ', 0, 'latin1');
  const cookie =
    (BigInt(crc32(Buffer.concat([Buffer.from('al azar'), Buffer.alloc(foto)]))) << 20n) | BigInt(foto);
  cabeza.writeBigUInt64LE(cookie, 4);
  cabeza.writeBigUInt64LE(BigInt(foto), 12);
  cabeza.writeUInt32LE(cual, 20);
  cabeza.writeUInt8(Number(bandera), 24);
  cabeza.writeUInt32LE(datos, 25);
  const suyos = Buffer.alloc(datos, foto % 256);
  const pie = Buffer.alloc(8);
  pie.write('AJUG', 0, 'latin1');
  pie.writeUInt32LE(crc32(suyos), 4);
  const sinRelleno = Buffer.concat([cabeza, suyos, pie]);
  return Buffer.concat([sinRelleno, Buffer.alloc((8 - (sinRelleno.length % 8)) % 8)]);
}
const enHexadecimal = (bytes: Buffer): string => bytes.toString('hex').replaceAll(/(..)(?=.)/gu, '$1 ');

const solidosDe = (estado: Estado): readonly Solido[] => montaje(estado).solidos;
const elDe = (estado: Estado, id: string): Solido | undefined =>
  solidosDe(estado).find((uno) => uno.id === id);
const letrasDe = ({ impresos = [] }: Pick<Solido, 'impresos'>): readonly string[] =>
  impresos.map(({ texto }) => texto);
const paso = (recorrido: string, cual: number): Estado => estadoDelPaso(recorrido, cual);

describe('lam-aguja-de-haystack', () => {
  it.each([
    ['la 7, en su tercer tamaño', LA_SIETE],
    ['la 8, que está borrada', LA_OCHO],
  ])('%s tiene los bytes que escribe el programa', (_, aguja) => {
    const { marca, cookie, clave, cual, bandera, largo, datos, pie, relleno, entrada } = aguja;
    const bytes = enBytes(aguja);
    expect(bytes.length).toBe(entrada.largo);
    expect(enHexadecimal(bytes.subarray(0, 29))).toBe([marca, cookie, clave, cual, bandera, largo].join(' '));
    expect(enHexadecimal(bytes.subarray(29 + datos))).toBe([pie, relleno].join(' '));
  });

  it('el volumen es el del programa: mil fotos en cuatro tamaños, 97,2 MB', () => {
    expect(programa).toContain('for foto in range(1000):');
    expect(programa).toContain('enumerate((60_000, 25_000, 9_000, 3_000))');
    expect(FOTOS * DATOS.length).toBe(4000);
    expect(salidas).toContain(`4000 fotos en un archivo de ${((FOTOS * LAS_CUATRO) / 1e6).toFixed(1)} MB`);
    const copias = solidosDe(REPOSO)
      .filter(({ id }) => id.startsWith('fotos/'))
      .map(({ copias }) => (copias?.cuantas ?? [0, 0, 0]).reduce((a, b) => a * b, 1));
    expect(copias).toEqual([1000, 1000, 1000, 1000]);
  });

  it('las agujas no se pisan, y cada una está donde dice su entrada', () => {
    for (const foto of [0, 24, 25, 999])
      for (const cual of [0, 1, 2]) {
        const [esta, otra] = [entradaDe(foto, cual), entradaDe(foto, cual + 1)];
        expect(esta.empieza + esta.largo).toBe(otra.empieza);
        expect(sitioDe(esta)[0]).toBeLessThan(sitioDe(otra)[0]);
        expect(sitioDe(esta)[2]).toBe(sitioDe(otra)[2]);
      }
    // La que se sube después cae en una fila nueva.
    expect((sitioDe(LA_ULTIMA)[2] - sitioDe(entradaDe(0, 0))[2]) / 0.26).toBeCloseTo(FILAS, 6);
    const [x, , z] = elDe(REPOSO, 'aguja/asta')?.en ?? [0, 0, 0];
    expect([x, z]).toEqual([sitioDe(LA_SIETE.entrada)[0], sitioDe(LA_SIETE.entrada)[2]]);
  });

  it('en el renglón de la memoria está escrito dónde empieza la aguja que se saca y lo que ocupa', () => {
    const suya = solidosDe(REPOSO).filter(({ pieza }) => pieza === 'memoria/entrada');
    expect(suya.flatMap(letrasDe)).toEqual(['7', '2', '765200', '9040']);
    expect(LA_SIETE.entrada).toMatchObject({ empieza: 765_200, largo: 9_040 });
  });

  it('al índice le falta la que se acaba de subir, y se apunta en la memoria al repasar el final', () => {
    expect(salidas).toContain('repasando el final salen 1 sin apuntar');
    expect(LA_COPIA.at(-1)).toEqual(entradaDe(FOTOS - 1, 3));
    const ultima = (cual: number): readonly string[] =>
      letrasDe(elDe(paso('arrancar', cual), 'fila/4') ?? {});
    expect([0, 1].map(ultima)).toEqual([[], []]);
    expect(ultima(2)).toEqual(['1000', '0', String(LA_ULTIMA.empieza), '48']);
  });

  it('al leer no hay nada escrito en los dados hasta que se lee la aguja, y entonces está toda', () => {
    const escritos = (cual: number): number =>
      solidosDe(paso('leer', cual)).filter((uno) => uno.id.startsWith('dado/') && letrasDe(uno).length > 0)
        .length;
    expect([0, 1].map(escritos)).toEqual([0, 40]);
    expect(LA_SIETE.entrada.largo - LA_SIETE.datos).toBe(40);
  });

  it('la borrada se descubre en su aguja, y en la memoria sigue como si nada', () => {
    const final = paso('arrancar', 3);
    expect(letrasDe(elDe(final, 'dado/bandera/0') ?? {})).toEqual(['01']);
    expect(letrasDe(elDe(final, 'fila/0') ?? {})).toEqual(['8', '0', '777280', '60040']);
    expect(salidas).toContain('la 8, recién borrada: borrada');
  });
});
