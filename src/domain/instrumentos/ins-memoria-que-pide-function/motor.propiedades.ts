import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '../../../application/laboratorio/_pruebas/arnes.ts';
import { mesaDeLasCajas } from './instrumento.ts';
import { BYTES_COMO_MUCHO, CAJAS, CAPTURAS, DE_LA_CAJA, disponer, juzgar, recortar } from './lambda.ts';
import { motor } from './motor.ts';
import type { Accion, Estado } from './motor.ts';

const captura = fc.constantFrom(...CAPTURAS);
const caja = fc.constantFrom(...CAJAS);
const accion: fc.Arbitrary<Accion> = fc.oneof(
  { weight: 4, arbitrary: fc.constant<Accion>({ tipo: 'avanzar' }) },
  { weight: 3, arbitrary: captura.map((una): Accion => ({ tipo: 'poner', captura: una })) },
  {
    weight: 2,
    arbitrary: fc.integer({ min: -1, max: 6 }).map((lugar): Accion => ({ tipo: 'quitar', lugar })),
  },
  { weight: 1, arbitrary: caja.map((una): Accion => ({ tipo: 'caja', caja: una })) },
);

probarAccionesDelLector(mesaDeLasCajas, accion, { historias: 60 });

const capturas = fc.array(captura, { maxLength: 7 });

const hastaElFinal = (desde: Estado): Estado => {
  let estado = desde;
  for (let toca = motor.siguiente(estado); toca !== null; toca = motor.siguiente(estado)) {
    estado = motor.reducir(estado, toca).estado;
  }
  return estado;
};

test.prop([capturas, captura, caja])(
  'cambiar algo al final deja lo mismo que empezar de nuevo con el cambio hecho',
  (primeras, otra, cual) => {
    const final = hastaElFinal(motor.iniciar({ capturas: primeras, caja: cual }));
    const { estado } = motor.reducir(final, { tipo: 'poner', captura: otra });
    expect(estado).toEqual(hastaElFinal(motor.iniciar({ capturas: estado.capturas, caja: cual })));
  },
);

test.prop([capturas, fc.nat(6)])('quitar una captura nunca hace la lambda más grande', (todas, lugar) => {
  const quedan = todas.filter((_, puesto) => puesto !== lugar);
  expect(disponer(quedan).bytes).toBeLessThanOrEqual(disponer(todas).bytes);
});

test.prop([capturas, caja])('dentro solo queda lo que cabe y se acepta', (todas, cual) => {
  const { destino, seAcepta, cabe } = juzgar(todas, cual);
  if (destino === 'en-el-hueco') {
    expect(cabe && seAcepta).toBe(true);
    expect(disponer(todas).bytes).toBeLessThanOrEqual(DE_LA_CAJA[cual].hueco);
  }
});

test.prop([capturas])('lo que se dibuja cabe en la tira y es el principio de lo que se pide', (todas) => {
  const caben = recortar(todas);
  expect(disponer(caben).bytes).toBeLessThanOrEqual(BYTES_COMO_MUCHO);
  expect(todas.slice(0, caben.length)).toEqual(caben);
});
