/** Qué se pide, qué se devuelve y qué se lee en cada caso de la lámina es lo que escribió el programa grabado del capítulo. */
import { describe, expect, it } from 'vitest';
import { estadoDelPaso, REPOSO } from '#contenido/laminas/lam-copia-superficial-y-profunda/casos.ts';
import type { Escena, Estado, Objeto } from '#contenido/laminas/lam-copia-superficial-y-profunda/casos.ts';
import lamina from '#contenido/laminas/lam-copia-superficial-y-profunda/lamina.ts';
import { montaje } from '#contenido/laminas/lam-copia-superficial-y-profunda/montaje.ts';
import otras from '../../ejemplos/semantica-de-valor/otras-copias/resultados.json';

const GRABADOS = otras.pasos.filter(({ id }) => id !== 'sin-copiarla');
type Grabado = (typeof GRABADOS)[number];

const MITADES = ['superficial', 'profunda'] as const;
/** En estos dos pasa algo en las dos mitades, y el programa lo cuenta de una vez. */
const EN_LAS_DOS = 'un-millon-de-alturas';

const estadosDe = (caso: string): readonly Estado[] => {
  const pasos = lamina.recorridos.find(({ id }) => id === caso)?.pasos;
  if (pasos === undefined) throw new RangeError(`La lámina no tiene ningún caso «${caso}»`);
  return pasos.map((_, i) => estadoDelPaso(caso, i));
};

/** Las escenas de la mitad en la que ocurre el caso. La otra se queda como estaba. */
function escenasDe(caso: string): readonly Escena[] {
  const estados = estadosDe(caso);
  const mitad = MITADES.find((una) => estados.some((estado) => estado[una] !== REPOSO[una]));
  if (mitad === undefined) throw new RangeError(`En «${caso}» no pasa nada`);
  return estados.map((estado) => estado[mitad]);
}

const objetosDe = ({ real, otro, tercero }: Escena): readonly Objeto[] =>
  [real, otro, tercero].filter((uno) => uno !== undefined);
const vivosDe = (escena: Escena): readonly Objeto[] => objetosDe(escena).filter(({ es }) => es !== 'muerto');

type Que = 'se pide' | 'se devuelve';
/** Lo que le pasa a cada trozo, por su número y en orden. */
type Historias = Readonly<Record<string, readonly Que[]>>;

const grabadas = ({ salida }: Grabado): Historias =>
  salida.split('\n').reduce<Historias>((van, linea) => {
    const { pedido, devuelto } =
      /se piden \d+ bytes.* trozo (?<pedido>\d)|se devuelve el trozo (?<devuelto>\d)/u.exec(linea)?.groups ??
      {};
    const cual = pedido ?? devuelto;
    return cual === undefined
      ? van
      : { ...van, [cual]: [...(van[cual] ?? []), pedido === undefined ? 'se devuelve' : 'se pide'] };
  }, {});

const dibujadas = (escenas: readonly Escena[]): Historias =>
  Object.fromEntries(
    ['1', '2', '3'].flatMap((cual) => {
      const veces = escenas.map((escena) => elTrozo(cual, escena)?.devuelto);
      const historia = veces.flatMap((devuelto, i): readonly Que[] => {
        const antes = veces[i - 1];
        if (devuelto === undefined) return [];
        const pedido: readonly Que[] = antes === undefined || devuelto < antes ? ['se pide'] : [];
        const hasta = antes === undefined || devuelto < antes ? 0 : antes;
        return [...pedido, ...Array.from({ length: devuelto - hasta }, (): Que => 'se devuelve')];
      });
      return historia.length === 0 ? [] : [[cual, historia]];
    }),
  );

const elTrozo = (cual: string, { trozos }: Escena) =>
  Object.entries(trozos).find(([suyo]) => suyo === cual)?.[1];

/** Los trozos que se devuelven de un paso al siguiente. */
const devueltosEntre = (antes: Escena, ahora: Escena): readonly string[] =>
  Object.entries(ahora.trozos).flatMap(([cual, { devuelto }]) =>
    Array.from({ length: Math.max(0, devuelto - (elTrozo(cual, antes)?.devuelto ?? 0)) }, () => cual),
  );

/** Los trozos que tenían las estelas que han muerto de un paso al siguiente. */
const deLasQueMueren = (antes: Escena, ahora: Escena): readonly string[] => {
  const siguen = new Set(vivosDe(ahora).map(({ nombre }) => nombre));
  return vivosDe(antes).flatMap(({ nombre, y }) =>
    typeof y === 'number' && !siguen.has(nombre) ? [String(y)] : [],
  );
};

/** «10 9.5 99», como se escribe en el dibujo. */
const alturas = (dichas: string): readonly string[] =>
  dichas
    .trim()
    .split(' ')
    .map((una) => una.replace('.', ','));

describe('los casos de la lámina', () => {
  it('están todos grabados, y no hay ninguno grabado que falte', () => {
    expect(lamina.recorridos.map(({ id }) => id).toSorted()).toEqual(GRABADOS.map(({ id }) => id).toSorted());
  });

  describe.each(GRABADOS.filter(({ id }) => id !== EN_LAS_DOS && id !== 'copia-prohibida'))(
    '$id',
    (grabado) => {
      const escenas = escenasDe(grabado.id);
      const delPrograma = grabadas(grabado);
      const delDibujo = dibujadas(escenas);

      it('se piden y se devuelven los mismos trozos', () => {
        expect(Object.keys(delDibujo)).toEqual(Object.keys(delPrograma));
        for (const [cual, historia] of Object.entries(delDibujo)) {
          expect(delPrograma[cual]?.slice(0, historia.length)).toEqual(historia);
          // Lo que el dibujo no llega a contar es que al final se devuelve.
          expect(delPrograma[cual]?.slice(historia.length).every((que) => que === 'se devuelve')).toBe(true);
        }
      });

      it('cada trozo lleva las alturas que caben en los bytes que se piden', () => {
        for (const { groups } of grabado.salida.matchAll(
          /se piden (?<bytes>\d+) bytes, el trozo (?<cual>\d)/gu,
        )) {
          const { bytes = '', cual = '' } = groups ?? {};
          const recien = escenas.map((escena) => elTrozo(cual, escena)).find((trozo) => trozo !== undefined);
          expect((recien?.alturas.length ?? 0) * 8).toBe(Number(bytes));
        }
      });

      it('en cada estela se leen las alturas que escribe el programa', () => {
        const leidas = [
          ...grabado.salida.matchAll(/^(?<quien>\w+), en el trozo (?<cual>\d): (?<dichas>.+)$/gmu),
        ];
        for (const { groups } of leidas) {
          const { quien = '', cual = '', dichas = '' } = groups ?? {};
          const vistas = escenas.flatMap((escena) =>
            vivosDe(escena)
              .filter(({ nombre, tambien }) => nombre === quien || tambien === quien)
              .filter(({ y }) => String(y) === cual)
              .map(({ y }) => (typeof y === 'number' ? escena.trozos[y]?.alturas : undefined)),
          );
          expect(vistas).toContainEqual(alturas(dichas));
        }
      });

      it('de las que pisa glibc solo se salva la tercera', () => {
        if (!grabado.salida.includes('la primera sigue igual')) return;
        expect(grabado.salida).toContain('la primera sigue igual: no; la segunda: no; la tercera: sí');
        expect(escenas.at(-1)?.trozos[1]?.alturas).toEqual([null, null, '8,1']);
      });

      it('se para como el programa', () => {
        const avisa = escenas.at(-1)?.aviso?.renglones.join(' ');
        if (grabado.senal === 'SIGABRT' && escenas.at(-1)?.trozos[1]?.devuelto === 2)
          expect(grabado.errores).toContain(avisa);
        else expect(avisa).toBeUndefined();
      });
    },
  );

  it.each(['asignar-con-la-del-compilador', 'asignar-con-una-de-verdad'])(
    'en «%s», `prueba` empieza con otras alturas que las de `real`',
    (caso) => {
      const [antes] = escenasDe(caso);
      expect(antes?.trozos[2]?.alturas).toHaveLength(3);
      expect(antes?.trozos[2]?.alturas).not.toEqual(antes?.trozos[1]?.alturas);
    },
  );

  it('la copia que se queda sin memoria no llega a nacer', () => {
    const ultima = escenasDe('sin-memoria-para-la-copia').at(-1);
    expect(ultima === undefined ? [] : objetosDe(ultima).map(({ nombre }) => nombre)).toEqual(['real']);
  });

  it('la copia prohibida no compila, y GCC lo dice con esas palabras', () => {
    const grabado = GRABADOS.find(({ id }) => id === 'copia-prohibida');
    const [primera] = escenasDe('copia-prohibida');
    expect(grabado?.errores).toContain(primera?.aviso?.renglones.join(' '));
    expect(grabado?.salida).toBe('');
  });

  it('con un millón de alturas, la copia del compilador no pide nada', () => {
    const salida = GRABADOS.find(({ id }) => id === EN_LAS_DOS)?.salida ?? '';
    const [deVerdad = '', delCompilador = ''] = salida.split('con la del compilador');
    const pedidos = (texto: string) => texto.match(/se piden 8000000 bytes/gu)?.length;
    const ultimo = estadosDe(EN_LAS_DOS).at(-1);
    expect(Object.keys(ultimo?.profunda.trozos ?? {})).toHaveLength(pedidos(deVerdad) ?? 0);
    expect(Object.keys(ultimo?.superficial.trozos ?? {})).toHaveLength(pedidos(delCompilador) ?? 0);
  });
});

describe('quién guarda qué dirección', () => {
  const todos = lamina.recorridos.flatMap(({ id }) =>
    estadosDe(id).map((estado, i) => ({ paso: `${id}/${String(i)}`, estado })),
  );

  it.each(todos)('en $paso, cada hilo va de un objeto vivo al trozo que guarda', ({ estado }) => {
    const { solidos } = montaje(estado);
    for (const mitad of MITADES) {
      const escena = estado[mitad];
      const conHilo = vivosDe(escena).filter(({ y }) => typeof y === 'number');
      const hilos = solidos.filter(({ id, forma }) => id.startsWith(`${mitad}/hilo/`) && forma === 'hilo');
      expect(hilos.map(({ id }) => id)).toEqual(
        conHilo.map(({ nombre, y }) => `${mitad}/hilo/${nombre}/${String(y)}`),
      );
      for (const { y } of conHilo) expect(escena.trozos).toHaveProperty(String(y));
    }
  });

  it.each(todos)('en $paso, quien guarda un puntero nulo dice que no tiene alturas', ({ estado }) => {
    const sinTrozo = MITADES.flatMap((mitad) => objetosDe(estado[mitad])).filter(
      ({ y, es }) => y === undefined && es === undefined,
    );
    expect(sinTrozo.filter(({ n }) => n !== '0')).toEqual([]);
  });

  it('el segundo nombre es el de la referencia que se declara o el del parámetro, y dura lo que su bloque', () => {
    const segundos = todos.flatMap(({ estado }) =>
      MITADES.flatMap((mitad) =>
        objetosDe(estado[mitad]).flatMap(({ tambien }) =>
          tambien === undefined ? [] : [`${estado[mitad].linea} ${tambien}`],
        ),
      ),
    );
    expect([...new Set(segundos)]).toEqual(['Estela& prueba = real; prueba', 'mirar(real); e']);
    expect(escenasDe('otro-nombre').map(({ real }) => real.tambien)).toEqual(['prueba', 'prueba', undefined]);
  });

  it.each(lamina.recorridos.map(({ id }) => id))('en «%s» se devuelve lo de quien muere', (caso) => {
    const estados = estadosDe(caso);
    for (const mitad of MITADES)
      for (const [i, estado] of estados.entries()) {
        const antes = estados[i - 1]?.[mitad];
        if (antes === undefined) continue;
        const ahora = estado[mitad];
        // `real` devuelve otra vez el suyo, y ahí se para el programa.
        const seRepite = ahora.aviso?.renglones[0] === 'double free';
        // La asignación que suelta antes de copiar devuelve sin que muera nadie.
        const suelta = caso === 'asignarla-a-si-misma' && mitad === 'profunda' && i === 1;
        expect(devueltosEntre(antes, ahora)).toEqual([
          ...deLasQueMueren(antes, ahora).toSorted(),
          ...(seRepite || suelta ? ['1'] : []),
        ]);
      }
  });

  it('con una copia de verdad cada trozo es de una sola estela, y ni se devuelve dos veces ni se pierde', () => {
    for (const { estado } of todos) {
      const { trozos } = estado.profunda;
      expect(Object.values(trozos).every(({ devuelto }) => devuelto < 2)).toBe(true);
      const suyos = vivosDe(estado.profunda).flatMap(({ y }) => (typeof y === 'number' ? [String(y)] : []));
      const guardadas = new Set(suyos);
      expect(suyos).toHaveLength(guardadas.size);
      const sueltos = Object.entries(trozos).filter(
        ([cual, { devuelto }]) => devuelto === 0 && !guardadas.has(cual),
      );
      expect(sueltos).toEqual([]);
    }
  });
});
