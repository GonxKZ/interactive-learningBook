/** Cada suelo tapa su aparato y deja ver los de los niveles de más arriba, y se van poniendo de uno en uno. */
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-niveles-de-the/lamina.ts';
import {
  EN_LA_MEMORIA,
  POR_VUELTA,
  PROCESOS,
  seApunta,
  SEGMENTOS,
} from '#contenido/laminas/lam-niveles-de-the/casos.ts';
import {
  alturaDe,
  APARATOS,
  CABEN,
  estadoDelPaso,
  montaje,
  NIVELES,
  REPOSO,
} from '#contenido/laminas/lam-niveles-de-the/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-niveles-de-the/montaje.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';

const APARATO = ['procesador', 'tambor', 'consola', 'cinta-0'];
const solido = (cual: string, estado = REPOSO): Solido => {
  const suyo = montaje(estado).solidos.find(({ id }) => id === cual);
  if (suyo === undefined) throw new Error(`no hay ningún «${cual}»`);
  return suyo;
};
const suelo = (nivel: number, estado = REPOSO) => {
  const suyo = solido(`suelo-${nivel}`, estado);
  if (suyo.forma !== 'hoja') throw new Error('un suelo es una hoja');
  return suyo;
};
const dentro = (contorno: readonly (readonly [number, number])[], x: number): boolean => {
  const lados = contorno.map(([lado]) => lado);
  return Math.min(...lados) <= x && x <= Math.max(...lados);
};
/** Si ese suelo tapa el aparato: está encima de él y no tiene ventana en su sitio. */
const tapa = (nivel: number, aparato: number): boolean => {
  const { en, hoja } = suelo(nivel);
  const x = solido(APARATO[aparato] ?? '').en[0] - en[0];
  return dentro(hoja.contorno, x) && !(hoja.huecos ?? []).some((hueco) => dentro(hueco, x));
};
const NIVEL = Array.from({ length: NIVELES }, (_, nivel) => nivel);
const pasosDe = (cual: string) => lamina.recorridos.find(({ id }) => id === cual)?.pasos ?? [];

describe('en el papel', () => {
  it('cada nivel tapa su aparato, y ninguno tapa el de otro', () => {
    for (const nivel of NIVEL)
      for (let aparato = 0; aparato < APARATOS; aparato++)
        expect([nivel, aparato, tapa(nivel, aparato)]).toEqual([nivel, aparato, nivel === aparato]);
  });

  it('los aparatos son los que cuenta la lámina, en el mismo orden', () => {
    expect(APARATO.map((cual) => solido(cual).pieza)).toEqual(
      lamina.piezas.flatMap(({ id, padre }) => (padre === 'maquina' ? [id] : [])),
    );
  });

  it('cada suelo lleva escrito su número y está encima del anterior', () => {
    for (const nivel of NIVEL) {
      expect(suelo(nivel).hoja.impresos).toEqual([expect.objectContaining({ texto: String(nivel) })]);
      expect(alturaDe(nivel)).toBeGreaterThan(alturaDe(nivel - 1));
    }
  });
});

describe('al contarlo', () => {
  const enElPaso = (recorrido: string, paso: number): Estado => estadoDelPaso(recorrido, paso);

  it('al llegar a un nivel, su suelo ya está puesto y el siguiente sigue en el aire', () => {
    for (const [paso, { pieza }] of pasosDe('lo-que-desaparece').entries()) {
      const estado = enElPaso('lo-que-desaparece', paso);
      const enSuSitio = NIVEL.filter((nivel) => suelo(nivel, estado).en[1] === suelo(nivel).en[1]);
      expect(enSuSitio).toEqual(NIVEL.slice(0, estado.suelos));
      expect(pieza).toBe(paso === 0 ? 'maquina' : `nivel-${estado.suelos - 1}`);
    }
  });

  /** Todos los pasos de todos los casos, con cómo queda cada uno. */
  const TODOS = lamina.recorridos.flatMap(({ id, pasos }) =>
    pasos.map(({ pieza, texto }, paso) => ({ caso: id, paso, pieza, texto, estado: enElPaso(id, paso) })),
  );

  it.each(TODOS.filter(({ estado }) => estado.aviso !== undefined))(
    '$caso, paso $paso: el aviso va por el escalón de lo que se cuenta, con algo encendido',
    ({ estado, pieza }) => {
      const [x, y] = solido('aviso', estado).en;
      const encima = NIVEL.filter((nivel) => dentro(suelo(nivel).hoja.contorno, x - suelo(nivel).en[0]));
      // Un aparato asoma por encima del suelo que hay debajo del que lo tapa.
      const aparato = lamina.piezas
        .filter(({ padre }) => padre === 'maquina')
        .findIndex(({ id }) => id === pieza);
      const suyo = aparato >= 0 ? aparato - 1 : Number(pieza.split('/')[0]?.slice('nivel-'.length));
      expect(encima.findLast((nivel) => alturaDe(nivel) <= y)).toBe(suyo);
      const { solidos } = montaje(estado);
      expect(solidos.filter(({ id, luz = 0 }) => id !== 'aviso' && luz > 0.35)).not.toEqual([]);
    },
  );

  it('en reposo no hay ningún aviso, ni procesos de prueba, ni letreros', () => {
    const ids = montaje(REPOSO).solidos.map(({ id }) => id);
    expect(ids.filter((id) => /^(?:aviso|prueba-|averia|sin-cinta)/u.test(id))).toEqual([]);
  });

  it.each(TODOS.filter(({ pieza }) => pieza.startsWith('maquina/')))(
    '$caso, paso $paso: cuando se habla de un aparato, el suelo que lo tapa está levantado',
    ({ estado, pieza }) => {
      const cual = lamina.piezas
        .filter(({ padre }) => padre === 'maquina')
        .findIndex(({ id }) => id === pieza);
      expect(estado.suelos).toBeLessThanOrEqual(cual);
    },
  );

  it.each(TODOS.filter(({ estado }) => estado.prueban !== undefined))(
    '$caso, paso $paso: hay tres procesos de prueba encima del último suelo puesto',
    ({ estado }) => {
      const { prueban = -1 } = estado;
      expect(prueban).toBe(estado.suelos - 1);
      const deOro = montaje(estado).solidos.filter(
        ({ forma, material, pieza = '' }) =>
          forma === 'cilindro' && material === 'oro' && pieza.startsWith(`nivel-${prueban}`),
      );
      expect(deOro).toHaveLength(3);
      for (const { en } of deOro) expect(en[1]).toBeCloseTo(alturaDe(prueban) + (prueban === 0 ? 0.1 : 0), 9);
    },
  );
});

/** Todos los pasos de todos los casos, y cómo está todo antes de empezar. */
const ESTADOS: readonly { cuando: string; estado: Estado }[] = [
  { cuando: 'en reposo', estado: REPOSO },
  ...lamina.recorridos.flatMap(({ id, pasos }) =>
    pasos.map((_, paso) => ({ cuando: `${id}, paso ${paso}`, estado: estadoDelPaso(id, paso) })),
  ),
];
const losDe = (recorrido: string): readonly Estado[] =>
  pasosDe(recorrido).map((_, paso) => estadoDelPaso(recorrido, paso));
/** Lo que hay escrito en un sólido, de arriba abajo. */
const escrito = (cual: string, estado: Estado): readonly string[] => {
  const suyo = solido(cual, estado);
  return ('impresos' in suyo ? (suyo.impresos ?? []) : []).map(({ texto }) => texto);
};

describe('el procesador', () => {
  it.each(ESTADOS)('$cuando: lo tiene uno solo, y ese no está esperando nada', ({ estado }) => {
    expect(estado.esperan).not.toContain(estado.corre);
    expect(new Set(estado.esperan).size).toBe(estado.esperan.length);
    if (estado.prueban !== undefined) return;
    const corre = solido('bandeja-corre', estado).en[2];
    const enElla = PROCESOS.filter((uno) => Math.abs(solido(`ficha-${uno}`, estado).en[2] - corre) < 1);
    expect(enElla).toEqual([estado.corre]);
  });

  it('al saltar el reloj, el que lo tenía podría seguir, y ninguno de los que esperan lo consigue', () => {
    const [antes, , despues] = losDe('salta-el-reloj');
    expect([antes?.corre, despues?.corre]).toEqual(['pr1', 'pr2']);
    expect(despues?.esperan).toEqual(antes?.esperan);
    expect(despues?.esperan).not.toContain('pr1');
  });
});

describe('los segmentos', () => {
  it.each(ESTADOS)('$cuando: cada uno está en una página, y en cada página, uno', ({ estado }) => {
    const { donde, frasesFijas = 0 } = estado;
    const paginas = SEGMENTOS.flatMap((nombre) => donde[nombre] ?? []);
    expect(new Set(paginas.map(seApunta)).size).toBe(paginas.length);
    for (const { de, cual } of paginas) {
      expect(cual).toBeGreaterThan(0);
      // Donde están las frases no cabe ningún segmento.
      expect(cual).toBeLessThanOrEqual(de === 'memoria' ? EN_LA_MEMORIA - frasesFijas : POR_VUELTA);
    }
  });

  it.each(ESTADOS)('$cuando: se dibuja cada uno donde dice el estado', ({ estado }) => {
    for (const nombre of SEGMENTOS) {
      const pagina = estado.donde[nombre];
      if (pagina === undefined) continue;
      const suyo = solido(`segmento-${nombre}`, estado);
      expect(suyo.pieza).toBe(pagina.de === 'memoria' ? 'nivel-1' : 'maquina/tambor');
    }
    const vacias = montaje(estado).solidos.filter(({ id }) => id.startsWith('pagina-m')).length;
    const enMemoria = SEGMENTOS.filter((nombre) => estado.donde[nombre]?.de === 'memoria').length;
    expect(vacias + enMemoria + (estado.frasesFijas ?? 0)).toBe(EN_LA_MEMORIA);
  });

  it.each(ESTADOS)('$cuando: en su casilla pone dónde está, salvo en la que no se corrige', ({ estado }) => {
    for (const nombre of SEGMENTOS) {
      const pagina = estado.donde[nombre];
      if (pagina === undefined) continue;
      const esLaVieja = estado.sinCorregir?.[0] === nombre;
      const [suNombre, pone] = escrito(`apunte-${nombre}`, estado);
      expect(suNombre).toBe(nombre);
      expect(pone === seApunta(pagina)).toBe(!esLaVieja);
    }
  });

  it('la casilla sin corregir lleva a la página en la que ahora está otro', () => {
    for (const estado of losDe('una-casilla-sin-corregir')) {
      const [, pagina] = estado.sinCorregir ?? [];
      const { e } = estado.donde;
      expect(pagina).toEqual(e);
      expect(escrito('apunte-b', estado)).toEqual(['b', 'm2']);
    }
  });
});

describe('el tambor', () => {
  /** Hacia dónde mira cada página. A cero, la que está llegando a la cabeza. */
  const vuelta = (estado: Estado): readonly number[] =>
    montaje(estado).solidos.flatMap(({ id, pieza, giro }) =>
      pieza === 'maquina/tambor' && /^(?:pagina|segmento)-/u.test(id) && giro !== undefined
        ? [((giro[1] % 360) + 360) % 360]
        : [],
    );

  it.each(ESTADOS.filter(({ estado }) => estado.suelos <= 1))(
    '$cuando: tiene doce páginas repartidas por la vuelta',
    ({ estado }) => {
      expect([...vuelta(estado)].sort((a, b) => a - b)).toEqual(
        Array.from({ length: POR_VUELTA }, (_, cual) => (360 / POR_VUELTA) * cual),
      );
    },
  );

  it('lo que se copia es lo que está pasando por la cabeza', () => {
    const copias = ESTADOS.filter(({ estado }) => estado.luces?.includes('cabeza') === true);
    expect(copias).toHaveLength(3);
    for (const { estado } of copias) {
      const encendido = estado.luces?.find((id) => id.startsWith('segmento-')) ?? '';
      expect((solido(encendido, estado).giro?.[1] ?? 1) % 360).toBeCloseTo(0, 9);
    }
  });

  it('el que se va de la memoria no vuelve a la página 8, que acaba de pasar, sino a la primera libre', () => {
    const [, , seDecide, seEscribe] = losDe('no-queda-sitio');
    if (seDecide === undefined || seEscribe === undefined) throw new Error('faltan pasos');
    const libre = (cual: number): boolean => {
      const suya = montaje({ ...seDecide, suelos: 1 }).solidos.find(({ id }) => id === `pagina-${cual}`);
      return suya?.material === 'carton';
    };
    const siguientes = Array.from({ length: POR_VUELTA }, (_, i) => ((seDecide.llega + i) % POR_VUELTA) + 1);
    expect(libre(8)).toBe(true);
    expect(siguientes.at(-1)).toBe(8);
    expect(seEscribe.donde.b).toEqual({ de: 'tambor', cual: siguientes.find(libre) });
    expect(seEscribe.llega).toBe(seEscribe.donde.b?.cual);
  });
});

describe('las consolas', () => {
  it.each(ESTADOS)('$cuando: solo habla uno a la vez, salvo cuando no hay turnos', ({ cuando, estado }) => {
    const hablan = Object.keys(estado.dicen ?? {}).length;
    expect(hablan).toBeLessThanOrEqual(cuando.startsWith('sin-turno') ? 2 : 1);
  });

  it('sin turnos, en el papel sale una letra de cada uno', () => {
    const [juntos, papel] = losDe('sin-turno-para-hablar');
    const { per = '', lec = '' } = juntos?.dicen ?? {};
    expect(papel?.papel).toEqual([Array.from(per, (una, i) => `${una}${lec.charAt(i)}`).join('')]);
  });
});

describe('las bandejas del nivel 3', () => {
  it('caben cuatro letras, sin salirse', () => {
    const estado = { ...REPOSO, entran: 'HOLA' };
    const bandeja = solido('bandeja-lec', estado);
    const letras = Array.from('HOLA', (una) => solido(`letra-lec-${una}`, estado));
    expect(letras).toHaveLength(CABEN);
    for (const una of letras) {
      if (una.forma !== 'caja' || bandeja.forma !== 'caja') throw new Error('no son cajas');
      expect(Math.abs(una.en[0] - bandeja.en[0]) + una.mide[0] / 2).toBeLessThan(bandeja.mide[0] / 2);
      expect(una.en[1]).toBeCloseTo(bandeja.en[1] + bandeja.mide[1], 9);
    }
  });

  it.each(ESTADOS)('$cuando: no se llena más de la cuenta, y no hay dos letras iguales', ({ estado }) => {
    for (const letras of [estado.entran, estado.salen]) {
      expect(letras.length).toBeLessThanOrEqual(CABEN);
      expect(new Set(letras).size).toBe(letras.length);
    }
  });

  it('el programa se lleva las letras en el orden en el que se leyeron', () => {
    const [, llena, trasPedirTres, trasPedirDos] = losDe('la-lectora-se-adelanta').map(
      ({ entran }) => entran,
    );
    expect(llena).toBe('HOLA');
    expect(trasPedirTres).toBe(llena?.slice(3));
    expect(trasPedirDos).toBe('');
  });
});
