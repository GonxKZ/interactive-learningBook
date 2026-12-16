import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { historias as generarHistorias } from './_pruebas/generadores.ts';
import { grafo } from './_pruebas/historia.ts';
import {
  antecedentesDe,
  ascendencia,
  caminoMasCorto,
  ciclos,
  componentesConCiclo,
  consecuentesDe,
  descendencia,
  hitosSinVinculos,
  indexarHistoria,
  islas,
  vinculosHaciaAtras,
} from './consultas.ts';
import type { Camino } from './consultas.ts';
import { TIPOS_DE_ARISTA } from './hipergrafo.ts';
import type { Hipergrafo, TipoDeArista } from './hipergrafo.ts';

const historias = generarHistorias({ hitos: 7, aristas: 13, anios: [1950, 1953] });

/** La misma historia con los hitos y las aristas en otro orden. */
const barajada = historias.chain((original) =>
  fc
    .record({
      hitos: fc.uniqueArray(fc.nat(), { minLength: original.hitos.length, maxLength: original.hitos.length }),
      aristas: fc.uniqueArray(fc.nat(), {
        minLength: original.aristas.length,
        maxLength: original.aristas.length,
      }),
    })
    .map(({ hitos, aristas }) => ({
      original,
      barajada: grafo(
        original.hitos
          .map((h, i) => ({ h, clave: hitos[i] ?? 0 }))
          .sort((a, b) => a.clave - b.clave)
          .map(({ h }) => h),
        original.aristas
          .map((a, i) => ({ a, clave: aristas[i] ?? 0 }))
          .sort((a, b) => a.clave - b.clave)
          .map(({ a }) => a),
      ),
    })),
);

// Todo lo que sigue se calcula a mano, sin pasar por el código que se prueba.

interface Flecha {
  readonly id: string;
  readonly desde: string;
  readonly hacia: string;
  readonly tipo: TipoDeArista;
}

const flechasDe = (
  historia: Hipergrafo,
  tipos: readonly TipoDeArista[] = TIPOS_DE_ARISTA,
): readonly Flecha[] =>
  historia.aristas
    .filter(({ tipo }) => tipos.includes(tipo))
    .map(({ id, desde, hacia, tipo }) => ({ id, desde, hacia, tipo }));

const cronologia = (historia: Hipergrafo): readonly string[] =>
  [...historia.hitos]
    .sort((a, b) => a.anio - b.anio || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
    .map(({ id }) => id);

/** Un tramo escrito como «e-123+» si sigue la flecha y «e-123-» si la remonta. */
type Huella = readonly string[];

const huella = (camino: Camino | null): Huella | null =>
  camino === null
    ? null
    : camino.pasos.map(({ vinculo, aFavor }) => `${vinculo.arista.id}${aFavor ? '+' : '-'}`);

function mejorPorFuerzaBruta(
  flechas: readonly Flecha[],
  desde: string,
  hacia: string,
  cualquiera: boolean,
): Huella | null {
  let mejor: Huella | null = null;
  const contrapelos = (camino: Huella): number => camino.filter((paso) => paso.endsWith('-')).length;
  const esMejor = (camino: Huella, otro: Huella): boolean => {
    if (camino.length !== otro.length) return camino.length < otro.length;
    if (contrapelos(camino) !== contrapelos(otro)) return contrapelos(camino) < contrapelos(otro);
    for (let i = 0; i < camino.length; i += 1) {
      const a = (camino[i] ?? '').slice(0, -1);
      const b = (otro[i] ?? '').slice(0, -1);
      if (a !== b) return a < b;
    }
    return false;
  };
  const andar = (actual: string, visitados: ReadonlySet<string>, camino: Huella): void => {
    if (actual === hacia) {
      if (mejor === null || esMejor(camino, mejor)) mejor = camino;
      return;
    }
    for (const flecha of flechas) {
      const salidas: [string, string][] = [];
      if (flecha.desde === actual) salidas.push([flecha.hacia, '+']);
      if (cualquiera && flecha.hacia === actual) salidas.push([flecha.desde, '-']);
      for (const [otro, signo] of salidas) {
        if (visitados.has(otro)) continue;
        andar(otro, new Set([...visitados, otro]), [...camino, `${flecha.id}${signo}`]);
      }
    }
  };
  andar(desde, new Set([desde]), []);
  return mejor;
}

function ciclosPorFuerzaBruta(
  orden: readonly string[],
  flechas: readonly Flecha[],
): readonly (readonly string[])[] {
  const posicion = new Map(orden.map((id, indice) => [id, indice]));
  const lugar = (id: string): number => posicion.get(id) ?? -1;
  const salidas = (id: string): readonly Flecha[] =>
    flechas
      .filter(({ desde }) => desde === id)
      .sort((a, b) => lugar(a.hacia) - lugar(b.hacia) || (a.id < b.id ? -1 : 1));
  const encontrados: string[][] = [];
  for (const inicio of orden) {
    const andar = (actual: string, visitados: ReadonlySet<string>, camino: readonly string[]): void => {
      for (const flecha of salidas(actual)) {
        if (flecha.hacia === inicio) encontrados.push([...camino, flecha.id]);
        else if (lugar(flecha.hacia) > lugar(inicio) && !visitados.has(flecha.hacia)) {
          andar(flecha.hacia, new Set([...visitados, flecha.hacia]), [...camino, flecha.id]);
        }
      }
    };
    andar(inicio, new Set([inicio]), []);
  }
  return encontrados;
}

function alcanzables(
  flechas: readonly Flecha[],
  desde: string,
  cualquiera = false,
): ReadonlyMap<string, number> {
  const distancias = new Map([[desde, 0]]);
  let frente = [desde];
  for (let distancia = 1; frente.length > 0; distancia += 1) {
    const siguiente: string[] = [];
    for (const actual of frente) {
      for (const flecha of flechas) {
        const otros = [
          ...(flecha.desde === actual ? [flecha.hacia] : []),
          ...(cualquiera && flecha.hacia === actual ? [flecha.desde] : []),
        ];
        for (const otro of otros) {
          if (distancias.has(otro)) continue;
          distancias.set(otro, distancia);
          siguiente.push(otro);
        }
      }
    }
    frente = siguiente;
  }
  return distancias;
}

describe('leyes de la historia indexada', () => {
  test.prop([historias])('los hitos van del más antiguo al más reciente', (grafoDePrueba) => {
    expect(indexarHistoria(grafoDePrueba).hitos.map(({ id }) => id)).toEqual(cronologia(grafoDePrueba));
  });

  test.prop([historias])('cada vínculo se ve una vez desde cada extremo', (grafoDePrueba) => {
    const historia = indexarHistoria(grafoDePrueba);
    const salen = historia.hitos.flatMap(({ id }) => historia.salen(id).map((v) => `${id}>${v.arista.id}`));
    const llegan = historia.hitos.flatMap(({ id }) => historia.llegan(id).map((v) => `${id}<${v.arista.id}`));
    expect(salen.sort()).toEqual(grafoDePrueba.aristas.map((a) => `${a.desde}>${a.id}`).sort());
    expect(llegan.sort()).toEqual(grafoDePrueba.aristas.map((a) => `${a.hacia}<${a.id}`).sort());
  });

  test.prop([barajada])(
    'el orden en que llegan los datos no cambia ninguna respuesta',
    ({ original, barajada }) => {
      const a = indexarHistoria(original);
      const b = indexarHistoria(barajada);
      const resumen = (historia: typeof a): unknown => ({
        hitos: historia.hitos.map(({ id }) => id),
        vinculos: historia.vinculos.map(({ arista: { id } }) => id),
        salen: historia.hitos.map(({ id }) => historia.salen(id).map(({ arista }) => arista.id)),
        llegan: historia.hitos.map(({ id }) => historia.llegan(id).map(({ arista }) => arista.id)),
        caminos: historia.hitos.flatMap((x) =>
          historia.hitos.map((y) => huella(caminoMasCorto(historia, x.id, y.id, { sentido: 'cualquiera' }))),
        ),
        ciclos: ciclos(historia).map((ciclo) => ciclo.map(({ arista: { id } }) => id)),
        componentes: componentesConCiclo(historia).map((grupo) => grupo.map(({ id }) => id)),
        islas: islas(historia).map((isla) => isla.map(({ id }) => id)),
      });
      expect(resumen(b)).toEqual(resumen(a));
    },
  );
});

describe('leyes de los parentescos', () => {
  test.prop([historias, fc.subarray([...TIPOS_DE_ARISTA])])(
    'filtrar por tipos es lo mismo que quitar las demás aristas',
    (grafoDePrueba, tipos) => {
      const historia = indexarHistoria(grafoDePrueba);
      const recortada = indexarHistoria({
        ...grafoDePrueba,
        aristas: grafoDePrueba.aristas.filter(({ tipo }) => tipos.includes(tipo)),
      });
      for (const { id } of historia.hitos) {
        const nombres = (
          vinculos: readonly { readonly arista: { readonly id: string } }[],
        ): readonly string[] => vinculos.map(({ arista }) => arista.id);
        expect(nombres(antecedentesDe(historia, id, { tipos }))).toEqual(nombres(recortada.llegan(id)));
        expect(nombres(consecuentesDe(historia, id, { tipos }))).toEqual(nombres(recortada.salen(id)));
        for (const otro of historia.hitos) {
          expect(huella(caminoMasCorto(historia, id, otro.id, { tipos, sentido: 'cualquiera' }))).toEqual(
            huella(caminoMasCorto(recortada, id, otro.id, { sentido: 'cualquiera' })),
          );
        }
      }
    },
  );

  test.prop([historias])(
    'la descendencia son los hitos alcanzables, a su distancia mínima',
    (grafoDePrueba) => {
      const historia = indexarHistoria(grafoDePrueba);
      const flechas = flechasDe(grafoDePrueba);
      for (const { id } of historia.hitos) {
        const esperada = [...alcanzables(flechas, id)].filter(([otro]) => otro !== id);
        const obtenida = descendencia(historia, id);
        expect(new Map(obtenida.map(({ hito, distancia }) => [hito.id, distancia] as const))).toEqual(
          new Map(esperada),
        );
        const distancias = obtenida.map(({ distancia }) => distancia);
        expect(distancias).toEqual([...distancias].sort((x, y) => x - y));
      }
    },
  );

  test.prop([historias])(
    'b desciende de a a la distancia d si y solo si a asciende de b a esa distancia',
    (g) => {
      const historia = indexarHistoria(g);
      for (const a of historia.hitos) {
        for (const { hito: b, distancia } of descendencia(historia, a.id)) {
          expect(ascendencia(historia, b.id).find(({ hito }) => hito.id === a.id)?.distancia).toBe(distancia);
        }
        for (const { hito: b, distancia } of ascendencia(historia, a.id)) {
          expect(descendencia(historia, b.id).find(({ hito }) => hito.id === a.id)?.distancia).toBe(
            distancia,
          );
        }
      }
    },
  );
});

describe('leyes del camino más corto', () => {
  test.prop([historias])(
    'siguiendo las flechas, es el mejor de todos los caminos posibles',
    (grafoDePrueba) => {
      const historia = indexarHistoria(grafoDePrueba);
      const flechas = flechasDe(grafoDePrueba);
      for (const a of historia.hitos) {
        for (const b of historia.hitos) {
          expect(huella(caminoMasCorto(historia, a.id, b.id))).toEqual(
            mejorPorFuerzaBruta(flechas, a.id, b.id, false),
          );
        }
      }
    },
  );

  test.prop([historias])(
    'en cualquier sentido, es el mejor de todos los caminos posibles',
    (grafoDePrueba) => {
      const historia = indexarHistoria(grafoDePrueba);
      const flechas = flechasDe(grafoDePrueba);
      for (const a of historia.hitos) {
        for (const b of historia.hitos) {
          expect(huella(caminoMasCorto(historia, a.id, b.id, { sentido: 'cualquiera' }))).toEqual(
            mejorPorFuerzaBruta(flechas, a.id, b.id, true),
          );
        }
      }
    },
  );

  test.prop([historias])('cada paso empieza donde acabó el anterior', (grafoDePrueba) => {
    const historia = indexarHistoria(grafoDePrueba);
    for (const a of historia.hitos) {
      for (const b of historia.hitos) {
        const camino = caminoMasCorto(historia, a.id, b.id, { sentido: 'cualquiera' });
        if (camino === null) continue;
        let actual = camino.desde.id;
        for (const { vinculo, aFavor } of camino.pasos) {
          expect(aFavor ? vinculo.desde.id : vinculo.hacia.id).toBe(actual);
          actual = aFavor ? vinculo.hacia.id : vinculo.desde.id;
        }
        expect(actual).toBe(camino.hacia.id);
      }
    }
  });
});

describe('leyes de lo que no es lineal', () => {
  test.prop([historias])(
    'los ciclos son exactamente los que encuentra la fuerza bruta, en el mismo orden',
    (g) => {
      const historia = indexarHistoria(g);
      expect(ciclos(historia).map((ciclo) => ciclo.map(({ arista: { id } }) => id))).toEqual(
        ciclosPorFuerzaBruta(cronologia(g), flechasDe(g)),
      );
    },
  );

  test.prop([historias, fc.nat(6)])(
    'con un máximo, son los primeros ciclos de la lista completa',
    (g, maximo) => {
      const historia = indexarHistoria(g);
      expect(ciclos(historia, { maximo })).toEqual(ciclos(historia).slice(0, maximo));
    },
  );

  test.prop([historias])(
    'dos hitos comparten grupo si y solo si cada uno alcanza al otro',
    (grafoDePrueba) => {
      const historia = indexarHistoria(grafoDePrueba);
      const flechas = flechasDe(grafoDePrueba);
      const grupos = componentesConCiclo(historia);
      const grupoDe = new Map(grupos.flatMap((grupo, indice) => grupo.map(({ id }) => [id, indice])));
      for (const a of historia.hitos) {
        const seSenala = flechas.some(({ desde, hacia }) => desde === a.id && hacia === a.id);
        const companeros = historia.hitos.filter(
          (b) =>
            b.id !== a.id && alcanzables(flechas, a.id).has(b.id) && alcanzables(flechas, b.id).has(a.id),
        );
        expect(grupoDe.has(a.id)).toBe(seSenala || companeros.length > 0);
        for (const b of companeros) expect(grupoDe.get(b.id)).toBe(grupoDe.get(a.id));
      }
      for (const grupo of grupos)
        expect(grupo.map(({ id }) => id)).toEqual(cronologia({ ...grafoDePrueba, hitos: grupo }));
    },
  );

  test.prop([historias])('las islas reparten todos los hitos y ningún vínculo las cruza', (grafoDePrueba) => {
    const historia = indexarHistoria(grafoDePrueba);
    const flechas = flechasDe(grafoDePrueba);
    const resultado = islas(historia);
    expect(resultado.flatMap((isla) => isla.map(({ id }) => id)).sort()).toEqual(
      grafoDePrueba.hitos.map(({ id }) => id).sort(),
    );
    for (const isla of resultado) {
      const [primero] = isla;
      const unidos = primero === undefined ? new Map() : alcanzables(flechas, primero.id, true);
      expect([...unidos.keys()].sort()).toEqual(isla.map(({ id }) => id).sort());
    }
    const tamanos = resultado.map((isla) => isla.length);
    expect(tamanos).toEqual([...tamanos].sort((x, y) => y - x));
  });

  test.prop([historias])('un hito no tiene vínculos si ninguna arista lo toca', (grafoDePrueba) => {
    const tocados = new Set<string>(grafoDePrueba.aristas.flatMap(({ desde, hacia }) => [desde, hacia]));
    expect(hitosSinVinculos(indexarHistoria(grafoDePrueba)).map(({ id }) => id)).toEqual(
      cronologia(grafoDePrueba).filter((id) => !tocados.has(id)),
    );
  });

  test.prop([historias])(
    'van hacia atrás los vínculos cuyo destino es de un año anterior',
    (grafoDePrueba) => {
      const anio = new Map<string, number>(grafoDePrueba.hitos.map(({ id, anio }) => [id, anio]));
      const esperados = grafoDePrueba.aristas
        .filter(({ desde, hacia }) => (anio.get(hacia) ?? 0) < (anio.get(desde) ?? 0))
        .map(({ id }) => id)
        .sort();
      expect(vinculosHaciaAtras(indexarHistoria(grafoDePrueba)).map(({ arista: { id } }) => id)).toEqual(
        esperados,
      );
    },
  );
});
