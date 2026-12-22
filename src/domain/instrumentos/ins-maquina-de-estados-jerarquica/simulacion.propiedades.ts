import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { aplanar, esHoja, type EstadoEscrito, type Maquina } from './maquina.ts';
import { enUnaSolaHoja } from './piezas.ts';
import { hojaActiva, iniciar, reducir, siguiente, type Estado } from './simulacion.ts';

const EVENTOS = ['a', 'b', 'c'] as const;

/** Un árbol cualquiera: a cada estado lo contiene uno de los anteriores, o ninguno. */
const maquina = fc.array(fc.integer({ min: -1, max: 6 }), { minLength: 1, maxLength: 7 }).chain((madres) => {
  const id = (i: number): string => `e${i}`;
  const madreDe = (i: number): string | null => {
    const madre = madres[i] ?? -1;
    return madre >= 0 && madre < i ? id(madre) : null;
  };
  const estados = madres.map((_, i): EstadoEscrito => {
    const dentro = madres.findIndex((__, j) => madreDe(j) === id(i));
    return { id: id(i), nombre: id(i), madre: madreDe(i), inicial: dentro === -1 ? null : id(dentro) };
  });
  const cual = fc.constantFrom(...estados.map((estado) => estado.id));
  return fc
    .uniqueArray(fc.record({ desde: cual, evento: fc.constantFrom(...EVENTOS), hacia: cual }), {
      selector: ({ desde, evento }) => `${desde} ${evento}`,
      maxLength: 12,
    })
    .chain((transiciones) => cual.map((inicial): Maquina => ({ inicial, estados, transiciones })));
});
const llegan = fc.array(fc.constantFrom(...EVENTOS), { maxLength: 8 });

function recorrer(
  una: Maquina,
  eventos: readonly string[],
  mirar: (estado: Estado) => void = () => undefined,
): Estado {
  let estado = iniciar({ maquina: una, llegan: eventos });
  mirar(estado);
  while (siguiente(estado) !== null) {
    estado = reducir(estado, { tipo: 'seguir' }).estado;
    mirar(estado);
  }
  return estado;
}

test.prop([maquina, llegan])('la máquina aplanada acaba siempre en la misma hoja', (una, eventos) => {
  expect(hojaActiva(recorrer(aplanar(una), eventos))).toBe(hojaActiva(recorrer(una, eventos)));
});

test.prop([maquina, llegan])('atiende todos los eventos, en el orden en que llegaron', (una, eventos) => {
  expect(recorrer(una, eventos).atendidos.map(({ evento }) => evento)).toEqual(eventos);
});

test.prop([maquina, llegan])('entre evento y evento está en una sola hoja', (una, eventos) => {
  recorrer(una, eventos, (estado) => {
    if (estado.fase.tipo === 'quieta') expect(enUnaSolaHoja(estado)).toBe(true);
  });
});

test.prop([maquina])('aplanar no escribe menos transiciones que las que sirven a alguna hoja', (una) => {
  const planas = aplanar(una).transiciones.length;
  const deHojas = una.transiciones.filter(({ desde }) => esHoja(una, desde)).length;
  expect(planas).toBeGreaterThanOrEqual(deHojas);
});
