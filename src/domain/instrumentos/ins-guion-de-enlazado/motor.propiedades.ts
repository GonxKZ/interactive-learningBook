import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { enlazar } from './enlace.ts';
import type { Accion } from './estado.ts';
import { DEL_CAPITULO, SIN_AT, TRAS_LAS_INSTRUCCIONES } from './guiones.ts';
import { mesaDelGuion } from './instrumento.ts';
import { PROGRAMAS } from './programas.ts';

const programa = fc.constantFrom('caja' as const, 'con-paredes' as const, 'recorrido' as const);
const LINEAS = DEL_CAPITULO.split('\n');

/** Guiones con alguna línea quitada, repetida o cambiada de sitio, y texto que no es un guion. */
const guion: fc.Arbitrary<string> = fc.oneof(
  fc.constantFrom(DEL_CAPITULO, SIN_AT, TRAS_LAS_INSTRUCCIONES),
  fc
    .tuple(
      fc.nat(LINEAS.length - 1),
      fc.nat(LINEAS.length - 1),
      fc.constantFrom('quitar', 'repetir', 'mover'),
    )
    .map(([una, otra, que]) => {
      const linea = LINEAS[una] ?? '';
      const resto = que === 'repetir' ? LINEAS : LINEAS.toSpliced(una, 1);
      return (que === 'quitar' ? resto : resto.toSpliced(otra, 0, linea)).join('\n');
    }),
  fc.tuple(fc.nat(0x3fff), fc.nat(64), fc.constantFrom('SRAM', 'FLASH')).map(([sitio, kibis, region]) =>
    DEL_CAPITULO.replace('0x20000000', `0x${(0x20000000 + sitio * 4).toString(16)}`)
      .replace('8K', `${kibis}K`)
      .replace('} > SRAM AT > FLASH', `} > ${region} AT > FLASH`),
  ),
  fc.string({ maxLength: 60 }),
);

const accion: fc.Arbitrary<Accion> = fc.oneof(
  { weight: 5, arbitrary: fc.constant<Accion>({ tipo: 'avanzar' }) },
  { weight: 1, arbitrary: guion.map((texto): Accion => ({ tipo: 'cambiar-guion', guion: texto })) },
  { weight: 1, arbitrary: programa.map((suyo): Accion => ({ tipo: 'cambiar-programa', programa: suyo })) },
);

probarAccionesDelLector(mesaDelGuion, accion, { historias: 40 });

test.prop([guion, programa])(
  'si enlaza, cada sección cabe en su región y empieza donde pide',
  (texto, suyo) => {
    const { entradas, pide } = PROGRAMAS[suyo];
    const { regiones, secciones, simbolos, quejas } = enlazar(texto, entradas, pide);
    fc.pre(quejas.length === 0);
    for (const { region, vma, tamano, entradas: suyas } of secciones) {
      const { desde = 0, cuantos = 0 } = regiones.find(({ nombre }) => nombre === region) ?? {};
      expect(vma).toBeGreaterThanOrEqual(desde);
      expect(vma + tamano).toBeLessThanOrEqual(desde + cuantos);
      for (const { entrada, vma: sitio } of suyas) expect(sitio % entrada.alineacion).toBe(0);
    }
    const conocidos = new Set(simbolos.map(({ nombre }) => nombre));
    expect(pide.filter((nombre) => !conocidos.has(nombre))).toEqual([]);
  },
);

test.prop([programa])('todos los bytes de las secciones recogidas están en alguna parte', (suyo) => {
  const { entradas, pide } = PROGRAMAS[suyo];
  const guionAmplio = DEL_CAPITULO.replace('8K', '64K');
  const { secciones } = enlazar(guionAmplio, entradas, pide);
  const colocadas = secciones.flatMap(({ entradas: suyas }) => suyas.map(({ entrada }) => entrada));
  const esperadas = entradas.filter(({ nombre }) => nombre !== '.ARM.exidx');
  expect(new Set(colocadas)).toEqual(new Set(esperadas));
});
