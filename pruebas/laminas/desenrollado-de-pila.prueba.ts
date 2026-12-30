/** Quién muere en cada caso de la lámina, y en qué orden, es lo que escribieron los programas grabados del capítulo. */
import { describe, expect, it } from 'vitest';
import { estadoDelPaso } from '#contenido/laminas/lam-desenrollado-de-pila/casos.ts';
import type { Estado, Objeto } from '#contenido/laminas/lam-desenrollado-de-pila/casos.ts';
import lamina from '#contenido/laminas/lam-desenrollado-de-pila/lamina.ts';
import { montaje } from '#contenido/laminas/lam-desenrollado-de-pila/montaje.ts';
import primero from '../../ejemplos/raii/desenrollado/resultados.json';
import otros from '../../ejemplos/raii/otros-finales/resultados.json';

const [subir] = primero.pasos;
if (subir === undefined) throw new RangeError('No hay nada grabado de `subir.cpp`');
const GRABADOS = [{ ...subir, id: 'sube-la-excepcion' }, ...otros.pasos];
type Grabado = (typeof GRABADOS)[number];

/** Los nombres de los renglones que empiezan por «nace» o por «muere», como se escriben en el código. */
const nombres = ({ salida }: Grabado, que: 'nace' | 'muere'): readonly string[] =>
  salida
    .split('\n')
    .filter((linea) => linea.startsWith(`${que} `))
    .map((linea) =>
      linea
        .slice(que.length + 1)
        .normalize('NFD')
        .replaceAll(/\p{Mn}/gu, ''),
    );

const estadosDe = (caso: string): readonly Estado[] =>
  (lamina.recorridos.find(({ id }) => id === caso)?.pasos ?? []).map((_, i) => estadoDelPaso(caso, i));
const alFinal = (caso: string): Estado => {
  const ultimo = estadosDe(caso).at(-1);
  if (ultimo === undefined) throw new RangeError(`La lámina no tiene ningún caso «${caso}»`);
  return ultimo;
};
const escrito = (estado: Estado): readonly string[] =>
  montaje(estado).solidos.flatMap(({ impresos = [] }) => impresos.map(({ texto }) => texto));

describe('los casos de la lámina', () => {
  it('están todos grabados, y no hay ninguno grabado que falte', () => {
    expect(lamina.recorridos.map(({ id }) => id).toSorted()).toEqual(GRABADOS.map(({ id }) => id).toSorted());
  });

  describe.each(GRABADOS)('$id', (grabado) => {
    const muertos = nombres(grabado, 'muere');

    it('mueren los mismos y en el mismo orden', () => {
      const { muertos: dibujados } = alFinal(grabado.id);
      expect(muertos.slice(0, dibujados.length)).toEqual(dibujados);
      // Algún caso se para en el `catch`, con `ventana` todavía viva.
      expect([[], ['ventana']]).toContainEqual(muertos.slice(dibujados.length));
    });

    it('los que quedan vivos son los que nacieron y no han muerto', () => {
      const { vivos, muertos: dibujados } = alFinal(grabado.id);
      const nacidos = nombres(grabado, 'nace');
      expect([...vivos, ...dibujados].toSorted()).toEqual(nacidos.toSorted());
    });

    it('cada vez muere el último que había nacido', () => {
      const pila: Objeto[] = [];
      let contados = 0;
      for (const { vivos, muertos: van, paso } of estadosDe(grabado.id)) {
        // El que se hizo con `new` no está en la pila, y no muere con su función.
        const enLaPila = vivos.filter((uno) => !(paso === 'puntero' && uno === 'rejilla'));
        for (const uno of van.slice(contados)) if (pila.includes(uno)) expect(pila.pop()).toBe(uno);
        contados = van.length;
        for (const uno of enLaPila) if (!pila.includes(uno)) pila.push(uno);
        expect(pila).toEqual(enLaPila);
      }
    });

    it('en la mesa se leen los puestos de todos los que han muerto', () => {
      const estado = alFinal(grabado.id);
      const puestos = estado.muertos.map((_, i) => String(i + 1));
      expect(
        escrito(estado)
          .filter((texto) => /^\d$/u.test(texto))
          .toSorted(),
      ).toEqual(puestos);
    });

    it('acaba como el programa', () => {
      const { cartel } = alFinal(grabado.id);
      const final =
        grabado.senal === 'SIGABRT'
          ? ['std::terminate()', 'SIGABRT']
          : grabado.id === 'con-exit'
            ? ['std::exit(0)', 'código 0']
            : undefined;
      expect(cartel?.renglones).toEqual(final);
    });

    it('la excepción lleva el mensaje que escribe el programa', () => {
      const mensaje = /(?:capturada:|what\(\):) +(?<texto>.+)$/mu.exec(
        `${grabado.salida}\n${grabado.errores}`,
      );
      const dichas = estadosDe(grabado.id).flatMap(({ excepciones }) =>
        excepciones.map(([, texto]) => texto),
      );
      const texto = mensaje?.groups?.['texto'];
      if (texto === undefined) expect(grabado.id === 'atender-en-medio' || dichas.length === 0).toBe(true);
      else expect(dichas.at(-1)).toBe(`"${texto}"`);
    });
  });
});

describe('cuando se para el programa', () => {
  it('el tipo de la última excepción es el que escribe la biblioteca', () => {
    for (const grabado of GRABADOS.filter(({ senal }) => senal !== null)) {
      const tipo = /instance of '(?<cual>[^']+)'/u.exec(grabado.errores)?.groups?.['cual'];
      expect(alFinal(grabado.id).excepciones.at(-1)?.[0]).toBe(tipo);
    }
  });

  it('si nadie la atiende, no se destruye nada', () => {
    expect(alFinal('sin-nadie-que-la-atienda').muertos).toEqual([]);
    expect(alFinal('sin-nadie-que-la-atienda').vivos).toHaveLength(4);
  });
});

describe('la excepción', () => {
  it('se ha destruido cuando acaba el `catch` que la atiende, y no antes', () => {
    for (const caso of ['sube-la-excepcion', 'atender-en-medio']) {
      const estados = estadosDe(caso);
      const atiende = estados.findIndex(({ atiende: quien }) => quien !== undefined);
      expect(atiende).toBeGreaterThan(-1);
      expect(estados.slice(0, atiende + 1).every(({ excepciones }) => excepciones.length === 1)).toBe(true);
      expect(estados.at(-1)?.excepciones).toEqual([]);
    }
  });

  it('si no la atiende nadie, sigue en su sitio al acabar el programa', () => {
    expect(alFinal('sin-nadie-que-la-atienda').excepciones).toHaveLength(1);
    expect(alFinal('un-destructor-que-lanza').excepciones).toHaveLength(2);
  });
});
