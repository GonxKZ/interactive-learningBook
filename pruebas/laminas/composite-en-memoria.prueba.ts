/** Las dos casas son la misma, ocupan lo que dijo el programa y ponen cada cosa en el mismo sitio de la pantalla. */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import lamina from '#contenido/laminas/lam-composite-en-memoria/lamina.ts';
import {
  CASA,
  coloca,
  CORRE,
  estadoDelPaso,
  hijosDe,
  REPOSO,
  SE_DIBUJAN,
  seVe,
  sinFin,
  TROZOS,
} from '#contenido/laminas/lam-composite-en-memoria/casos.ts';
import type { Escena, Estado, Punto, Quien } from '#contenido/laminas/lam-composite-en-memoria/casos.ts';
import { montaje } from '#contenido/laminas/lam-composite-en-memoria/montaje.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';

const { solidos } = montaje(REPOSO);
const buscar = (cual: string, entre: readonly Solido[] = solidos): Solido => {
  const solido = entre.find(({ id }) => id === cual);
  if (solido === undefined) throw new Error(`no hay ningún «${cual}»`);
  return solido;
};
/** Lo que se lee en una casilla. En blanco, si no lleva nada. */
const dice = (cual: string, entre: readonly Solido[] = solidos): string =>
  (buscar(cual, entre).impresos ?? []).map(({ texto }) => texto).join(' ');
const ancho = (solido: Solido): number => {
  if (!('mide' in solido)) throw new Error(`«${solido.id}» no tiene medidas`);
  return solido.mide[0];
};
/** Las piezas que no son como la que está en su mismo sitio de la otra escena. */
const distintasDe = (una: Escena, otra: Escena): Escena =>
  otra.filter((pieza, i) => JSON.stringify(pieza) !== JSON.stringify(una[i]));
/** Lo que hay en el array de la primera ventana. Una dirección es un punto, y lo que sobra está en blanco. */
const casillas = (entre: readonly Solido[] = []): readonly string[] =>
  entre.filter(({ id }) => /^suyos-1-\d-0$/u.test(id)).map(({ id }) => dice(id, entre));
/** Los estados de un recorrido, uno por paso. */
const pasosDe = (cual: string): readonly Estado[] =>
  (lamina.recorridos.find(({ id }) => id === cual)?.pasos ?? []).map((_, paso) => estadoDelPaso(cual, paso));
const pasoDe = (cual: string, paso: number): Estado => {
  const estado = pasosDe(cual)[paso];
  if (estado === undefined) throw new Error(`«${cual}» no tiene paso ${String(paso)}`);
  return estado;
};
/** Lo que hay escrito en la tira de la pantalla, por piezas. */
const escrito = ({ filas, pantalla }: Estado): ReadonlyMap<Quien, Punto> =>
  new Map(
    filas.flatMap(({ quien }, i) => {
      const punto = pantalla[i];
      return punto === undefined ? [] : [[quien, punto] as const];
    }),
  );
const EN_SU_SITIO = escrito(REPOSO);

/** Lo que imprimió `siete.cpp`: lo que ocupa cada cosa y las posiciones, que coinciden. */
const salida = (() => {
  const { pasos } = z
    .object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) })
    .parse(
      JSON.parse(
        readFileSync(
          resolve(
            import.meta.dirname,
            '../../ejemplos/patrones-clasicos-de-estructura/escena/resultados.json',
          ),
          'utf8',
        ),
      ),
    );
  return pasos.find(({ id }) => id === 'siete')?.salida ?? '';
})();
const enLaSalida = (patron: RegExp): number => Number(patron.exec(salida)?.[1] ?? Number.NaN);

/** Los bytes de unas casillas, medidos con la vara de una del array, que son cuatro. */
const bytes = (ids: RegExp): number => {
  const unByte = (ancho(buscar('sitio-0-x')) + 0.07) / 4;
  return solidos
    .filter(({ id }) => ids.test(id))
    .reduce(
      (suma, solido) => suma + Math.round((ancho(solido) + 0.07) / unByte) * (solido.copias?.cuantas[0] ?? 1),
      0,
    );
};

describe('lo que ocupa cada casa', () => {
  it('cada objeto mide lo que dijo el programa', () => {
    expect(bytes(/^casa-\d-\d$/u)).toBe(enLaSalida(/Grupo (\d+)/u));
    expect(bytes(/^ventana-4-\d-\d$/u)).toBe(enLaSalida(/Grupo (\d+)/u));
    expect(bytes(/^dibujo-2-\d-\d$/u)).toBe(enLaSalida(/Dibujo ocupa (\d+)/u));
  });

  it('todos juntos son los pedidos, menos los arrays de un solo hijo que se tiraron al crecer', () => {
    const conObjetos = bytes(/^(?:casa|hijos|ventana-\d|suyos-\d|dibujo-\d)-\d-\d$/u);
    // Cada uno de los tres vectores pidió primero sitio para un puntero, y después para dos.
    expect(conObjetos + 3 * 8).toBe(enLaSalida(/con objetos .* (\d+) bytes/u));
  });

  it('en el array van seguidas, y de una línea se llenan cuatro columnas', () => {
    expect(bytes(/^sitio-\d-(?:padre|x|y|dibujo|relleno)$/u)).toBe(enLaSalida(/en un array .* (\d+) bytes/u));
    expect(bytes(/^pantalla-\d-[xy]$/u)).toBe(enLaSalida(/para la pantalla, (\d+) bytes/u));
    expect(bytes(/^sitio-[0-3]-(?:padre|x|y|dibujo|relleno)$/u)).toBe(64);
    const [x] = buscar('linea-0').en;
    expect(
      CASA.filter(
        ({ quien }) => Math.abs(buscar(`sitio-${String(quien)}-x`).en[0] - x) < ancho(buscar('linea-0')) / 2,
      ),
    ).toEqual(CASA.slice(0, 4));
  });

  it('los trozos que hay que ir a buscar están numerados, y son los que se pidieron y siguen ahí', () => {
    const contados = montaje(pasoDe('cuantas-lineas', 0)).solidos;
    expect(TROZOS.map((trozo) => dice(`${trozo}-cual`, contados))).toEqual(
      TROZOS.map((_, i) => String(i + 1)),
    );
    // Los tres arrays de un solo hijo se devolvieron.
    expect(TROZOS.length).toBe(enLaSalida(/con objetos\s+(\d+)/u) - 3);
  });
});

describe('la casa', () => {
  it('cada padre va antes que sus hijos, y en los objetos y en el array pone lo mismo', () => {
    CASA.forEach(({ quien, padre, x, y, dibujo }, sitio) => {
      expect(padre).toBeLessThan(sitio);
      const objeto = quien === 0 ? 'casa' : `${dibujo ? 'dibujo' : 'ventana'}-${String(quien)}`;
      const suyo = [String(x), String(y)];
      expect([dice(`${objeto}-1-0`), dice(`${objeto}-1-1`)]).toEqual(suyo);
      expect([dice(`sitio-${String(quien)}-x`), dice(`sitio-${String(quien)}-y`)]).toEqual(suyo);
    });
  });

  it('los cuatro dibujos caen dentro de su ventana', () => {
    const caen = coloca(CASA).filter((_, i) => CASA[i]?.dibujo);
    expect(caen).toEqual([
      { x: 100, y: 60 },
      { x: 102, y: 62 },
      { x: 120, y: 60 },
      { x: 122, y: 62 },
    ]);
    for (const { quien, padre } of CASA.filter(({ dibujo }) => dibujo)) {
      const [una, otra] = [buscar(`vista-${String(quien)}`), buscar(`vista-${String(padre)}`)];
      expect(Math.abs(una.en[0] - otra.en[0]) + ancho(una) / 2).toBeLessThan(ancho(otra) / 2);
    }
  });
});

describe('colocarla', () => {
  it('a cada objeto le llega lo que, sumado a lo suyo, da el punto en el que se pinta', () => {
    for (const estado of [...pasosDe('de-puntero-en-puntero'), pasoDe('otro-hijo', 1)]) {
      const { arbol, llamada } = estado;
      const [quien, lleva] = [llamada?.a, llamada?.lleva];
      const suya = arbol.find((una) => una.quien === quien);
      const cae = coloca(arbol)[arbol.findIndex((una) => una.quien === quien)];
      // En el segundo paso la casa ya ha sumado, y lo que lleva es lo que les va a pasar a los suyos.
      const yaSumado = estado.luces.includes('hijos') && quien === 0;
      expect(cae).toEqual(
        yaSumado ? lleva : { x: (lleva?.x ?? 0) + (suya?.x ?? 0), y: (lleva?.y ?? 0) + (suya?.y ?? 0) },
      );
      expect(dice('llamada', montaje(estado).solidos)).toBe(
        `${String(lleva?.x ?? '')}, ${String(lleva?.y ?? '')}`,
      );
    }
  });

  it('de principio a fin, en la otra tira solo está escrito lo que ya se ha colocado', () => {
    pasosDe('de-principio-a-fin').forEach((ahora, paso) => {
      const suyos = montaje(ahora).solidos;
      expect(CASA.map(({ quien }) => dice(`pantalla-${String(quien)}-x`, suyos) !== '')).toEqual(
        CASA.map((_, sitio) => sitio <= paso),
      );
    });
  });

  it('al mover la casa se cambia un número y las siete caen a la misma distancia', () => {
    const fin = pasoDe('se-mueve-la-casa', 2);
    expect(distintasDe(CASA, fin.filas)).toHaveLength(1);
    expect(fin.pantalla).toEqual(coloca(CASA).map(({ x, y }) => ({ x: x + CORRE, y })));
  });
});

describe('cambiarla', () => {
  it('el ojo de buey ocupa la casilla de la ventana, y la casa no cambia', () => {
    const { arbol } = pasoDe('otro-hijo', 1);
    expect(hijosDe(arbol, 0).map(({ quien, dibujo }) => [quien, dibujo])).toEqual([
      [1, false],
      [8, true],
    ]);
    const suyos = montaje(pasoDe('otro-hijo', 1)).solidos;
    for (const casilla of ['casa-1-0', 'casa-1-1', 'casa-2-0'])
      expect(buscar(casilla, suyos).en).toEqual(buscar(casilla).en);
  });

  it('la maceta no está enlazada hasta que cabe, y cae dentro de su ventana', () => {
    const [suelta, enlazada, puesta] = pasosDe('una-maceta').map((estado) => montaje(estado).solidos);
    const hay = (id: string, entre: readonly Solido[] = []): boolean =>
      entre.some((solido) => solido.id.startsWith(id));
    expect([hay('suyos-7', suelta), hay('suyos-7', enlazada)]).toEqual([false, true]);
    expect([casillas(suelta), casillas(enlazada)]).toEqual([
      ['•', '•'],
      ['•', '•', '•', ''],
    ]);
    const [maceta, ventana] = [buscar('vista-7', puesta), buscar('vista-1', puesta)];
    expect(Math.abs(maceta.en[0] - ventana.en[0]) + ancho(maceta) / 2).toBeLessThan(ancho(ventana) / 2);
  });

  it('al quitar una ventana quedan números que no son de nadie, hasta que se corrigen', () => {
    const [, mal, bien] = pasosDe('se-quita-una-ventana');
    const perdidos = (estado: Estado | undefined): number =>
      estado?.filas.filter(({ padre }) => padre >= estado.filas.length).length ?? Number.NaN;
    expect([perdidos(mal), perdidos(bien)]).toEqual([2, 0]);
    const quedan = escrito(pasoDe('se-quita-una-ventana', 2));
    for (const [quien, punto] of quedan) expect([quien, punto]).toEqual([quien, EN_SU_SITIO.get(quien)]);
    expect(quedan.size).toBe(4);
  });
});

describe('la casa dentro de su ventana', () => {
  it('con objetos, cada vuelta llega con 100, 60 más que la anterior y ninguna llamada termina', () => {
    const reciben = sinFin(SE_DIBUJAN);
    expect(reciben.slice(0, 4)).toEqual([
      { x: 0, y: 0 },
      { x: 100, y: 50 },
      { x: 100, y: 60 },
      { x: 200, y: 110 },
    ]);
    reciben.slice(0, -2).forEach(({ x, y }, i) => {
      expect(reciben[i + 2]).toEqual({ x: x + 100, y: y + 60 });
    });
    const [puesta = [], dosVueltas = [], llena = []] = pasosDe('dentro-de-si-misma').map(
      (estado) => montaje(estado).solidos,
    );
    // Con un tercer puntero, el vector dobla su array.
    expect(casillas(puesta)).toEqual(['•', '•', '•', '']);
    const cuantas = (entre: readonly Solido[]): number =>
      entre.filter(({ id }) => /^pila-\d-lleva$/u.test(id)).length;
    expect([cuantas(puesta), cuantas(dosVueltas), cuantas(llena)]).toEqual([0, 4, SE_DIBUJAN]);
    expect(dice('pila-3-quien', dosVueltas)).toBe('ventana');
  });

  it('en el array la pasada acaba, y la casa se va de la hoja', () => {
    const estado = pasoDe('dentro-de-si-misma', 3);
    expect(distintasDe(CASA, estado.filas).map(({ quien, padre }) => [quien, padre])).toEqual([[0, 1]]);
    expect(estado.pantalla[0]).toEqual({ x: 200, y: 110 });
    const despues = coloca(
      estado.filas,
      estado.pantalla.flatMap((punto) => (punto === undefined ? [] : [punto])),
    );
    expect(despues[0]).toEqual({ x: 300, y: 170 });
    expect([...seVe(estado).keys()]).toEqual([]);
  });
});

describe('lo que sale mal', () => {
  it('con el hijo antes que el padre se falla, luego parece arreglado y luego llega tarde', () => {
    const [primero, segundo, tercero] = pasosDe('hijo-antes-que-padre').map(escrito);
    expect([primero?.get(2), primero?.get(3)]).toEqual([
      { x: 0, y: 0 },
      { x: 2, y: 2 },
    ]);
    expect(segundo).toEqual(EN_SU_SITIO);
    const corridas = [...(tercero ?? [])].filter(([quien, { x }]) => x !== EN_SU_SITIO.get(quien)?.x);
    expect(corridas.map(([quien]) => quien).toSorted()).toEqual([0, 1, 4, 5, 6]);
  });

  it('escribiendo encima, el primer fotograma sale bien y el segundo no', () => {
    const [primero, segundo] = pasosDe('escribir-encima');
    expect(primero?.filas.map(({ x, y }) => ({ x, y }))).toEqual(coloca(CASA));
    const enElSegundo = new Map(segundo?.filas.map(({ quien, x, y }) => [quien, { x, y }] as const));
    expect([enElSegundo.get(1), enElSegundo.get(2)]).toEqual([
      { x: 200, y: 110 },
      { x: 300, y: 170 },
    ]);
    // De la casa solo queda la fachada, que no tiene a quién sumar.
    expect([...seVe(pasoDe('escribir-encima', 1)).keys()]).toEqual([0]);
  });
});
