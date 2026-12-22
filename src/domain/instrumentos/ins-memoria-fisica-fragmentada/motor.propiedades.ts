import { fc, it } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeLaMemoriaFragmentada } from './instrumento.ts';
import type { Accion, Estado } from './motor.ts';

const region = fc.integer({ min: -1, max: 3 });
const pagina = fc.integer({ min: -1, max: 16 });

const accion: fc.Arbitrary<Accion> = fc.oneof(
  fc.record({ tipo: fc.constant('tocar' as const), region, pagina }),
  fc.record({ tipo: fc.constant('soltar' as const), region, pagina }),
  fc.record({ tipo: fc.constant('juntar' as const), region }),
  fc.record({ tipo: fc.constant('mover' as const) }),
  fc.record({
    tipo: fc.constant('colocar' as const),
    marco: fc.integer({ min: -1, max: 96 }),
    que: fc.constantFrom('otro' as const, 'sistema' as const, 'nada' as const),
  }),
  fc.record({ tipo: fc.constant('cerrar-otro' as const) }),
  fc.record({
    tipo: fc.constant('elegir' as const),
    politica: fc.constantFrom('pequenas' as const, 'enorme-al-tocar' as const, 'reservar' as const),
    compacta: fc.boolean(),
  }),
);

probarAccionesDelLector(mesaDeLaMemoriaFragmentada, accion);

/** Lo que se lee de cada pieza que se puede señalar. */
function valores(estado: Estado): ReadonlyMap<string, string> {
  const { motor } = mesaDeLaMemoriaFragmentada;
  const vistos = new Map<string, string>();
  const cola = [...motor.piezas(estado)];
  for (const id of cola) {
    const pieza = motor.examinar(estado, id);
    if (pieza === null) continue;
    vistos.set(id, `${pieza.valor} [${pieza.partes.join(' ')}]`);
    cola.push(...pieza.partes);
  }
  return vistos;
}

describe('lo que se cuenta y lo que cambia', () => {
  const politica = fc.constantFrom('pequenas' as const, 'enorme-al-tocar' as const, 'reservar' as const);
  const memoria = fc
    .array(fc.constantFrom('.', '.', '.', 'm', 'f'), { minLength: 48, maxLength: 48 })
    .map((letras) => letras.join(''));

  it.prop([memoria, politica, fc.boolean(), fc.array(accion, { maxLength: 15 })])(
    'cada pieza que cambia de valor está citada',
    (inicial, como, compacta, acciones) => {
      const { motor } = mesaDeLaMemoriaFragmentada;
      let estado = motor.iniciar({ memoria: inicial, regiones: 3, politica: como, compacta, guion: [] });
      for (const una of acciones) {
        const { estado: despues, sucesos } = motor.reducir(estado, una);
        const citadas = sucesos.flatMap((suceso) => motor.narrar(suceso).piezas ?? []);
        const [antes, ahora] = [valores(estado), valores(despues)];
        const cambiadas = [...new Set([...antes.keys(), ...ahora.keys()])].filter(
          (id) => antes.get(id) !== ahora.get(id),
        );
        expect(citadas).toEqual(expect.arrayContaining(cambiadas));
        if (cambiadas.length > 0)
          expect(sucesos.map((suceso) => motor.narrar(suceso).texto).join(' ')).not.toContain('como está');
        estado = despues;
      }
    },
  );
});
