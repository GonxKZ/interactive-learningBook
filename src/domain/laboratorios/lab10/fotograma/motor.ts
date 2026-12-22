/**
 * La mesa del grafo del fotograma: se declara qué hace cada pase, se compila y se manda a la tarjeta.
 *
 * El descarte es el recuento de O'Donnell. La tarjeta es de mentira: dice cuándo empieza cada pase según
 * las barreras que haya, y lleva la cuenta de qué hay escrito en cada página de su memoria.
 */
import type { Motor, Transicion } from '../../nucleo/motor.ts';
import { cifra } from '../comun/texto.ts';
import { chocan, mismasDependencias, versiones } from './compilar.ts';
import type { Plan } from './compilar.ts';
import { barrerasPuestas, iniciar, planDe } from './estado.ts';
import type { Accion, Configuracion, Estado, Suceso } from './estado.ts';
import { EFECTOS, FICHA, pase, pasesCon } from './grafo.ts';
import type { IdPase } from './grafo.ts';
import { describir, narrar, NOMBRE_DE_EFECTO, NOMBRE_DE_REPARTO, NOMBRE_DE_PASE } from './palabras.ts';
import { examinar, piezas } from './piezas.ts';
import { ejecutar, finDe } from './tarjeta.ts';

type Paso = Transicion<Estado, Suceso>;

function declarar(estado: Estado): Paso {
  const { orden, efectos, hechos } = estado;
  const cual = orden[hechos];
  if (cual === undefined) return { estado, sucesos: [{ tipo: 'acabado' }] };
  const { lee, escribe } = pase(cual, efectos);
  const acaba = hechos + 1 === orden.length;
  return {
    estado: { ...estado, fase: acaba ? 'descartar' : 'declarar', hechos: acaba ? 0 : hechos + 1 },
    sucesos: [{ tipo: 'declarado', pase: cual, lee, escribe }],
  };
}

function descartarUno(estado: Estado): Paso {
  const { descartes } = planDe(estado);
  const descarte = descartes[estado.hechos];
  const acaba = estado.hechos + 1 >= descartes.length;
  return {
    estado: { ...estado, fase: acaba ? 'repartir' : 'descartar', hechos: acaba ? 0 : estado.hechos + 1 },
    sucesos: [descarte === undefined ? { tipo: 'nada-que-quitar' } : { tipo: 'descartado', descarte }],
  };
}

function repartir(estado: Estado): Paso {
  const { pico, minimo, sueltas, aparte, barreras } = planDe(estado);
  return {
    estado: { ...estado, fase: 'ejecutar', hechos: 0 },
    sucesos: [
      {
        tipo: 'repartida',
        pico,
        minimo,
        sueltas,
        aparte,
        barreras: barreras.filter(({ id }) => !estado.sinBarreras.includes(id)).length,
      },
    ],
  };
}

/** El fotograma acabado se queda a la vista hasta que se manda el primer pase del siguiente. */
const enElSiguiente = (estado: Estado): Estado => ({
  ...estado,
  hechos: 0,
  fotograma: estado.fotograma + 1,
  empezo: finDe(estado),
  ejecutados: [],
});

function ejecutarUno(antes: Estado): Paso {
  const plan = planDe(antes);
  const estado = antes.hechos === plan.pases.length ? enElSiguiente(antes) : antes;
  const { hechos, fotograma, configuracion, averias: deAntes } = estado;
  const cual = plan.pases[hechos];
  if (cual === undefined) return { estado, sucesos: [{ tipo: 'acabado' }] };
  const { tarjeta, ejecucion, espera, averias } = ejecutar(
    plan,
    barrerasPuestas(plan, estado.sinBarreras),
    estado,
    cual,
  );
  const hecho: Suceso[] = [
    { tipo: 'ejecutado', ...ejecucion, espera },
    ...averias.map((averia): Suceso => ({ tipo: 'averia', averia })),
  ];
  const despues: Estado = { ...estado, ...tarjeta, averias: [...deAntes, ...averias], hechos: hechos + 1 };
  if (hechos + 1 < plan.pases.length) return { estado: despues, sucesos: hecho };
  const cierre: Suceso = {
    tipo: 'fotograma',
    numero: fotograma,
    dura: finDe(tarjeta) - estado.empezo,
    averias: despues.averias.length,
  };
  const ultimo = fotograma + 1 >= configuracion.fotogramas;
  return {
    estado: ultimo ? { ...despues, fase: 'acabado' } : despues,
    sucesos: [...hecho, cierre],
  };
}

function seguir(estado: Estado): Paso {
  switch (estado.fase) {
    case 'declarar':
      return declarar(estado);
    case 'descartar':
      return descartarUno(estado);
    case 'repartir':
      return repartir(estado);
    case 'ejecutar':
      return ejecutarUno(estado);
    case 'acabado':
      return { estado, sucesos: [{ tipo: 'acabado' }] };
  }
}

/** Cambia el grafo y vuelve a compilarlo desde el descarte, con la tarjeta vacía. El reloj sigue. */
function recompilar(estado: Estado, porque: Accion['tipo'], que: string): Paso {
  return {
    estado: {
      ...estado,
      fase: 'descartar',
      hechos: 0,
      fotograma: 0,
      empezo: finDe(estado),
      ejecutados: [],
      memoria: [],
      averias: [],
    },
    sucesos: [{ tipo: 'recompilar', porque, que }],
  };
}

function mover(estado: Estado, tipo: 'adelantar' | 'retrasar', cual: IdPase): Paso {
  const { orden, efectos } = estado;
  const lugar = orden.indexOf(cual);
  const destino = tipo === 'adelantar' ? lugar - 1 : lugar + 1;
  const vecino = orden[destino];
  if (lugar < 0 || vecino === undefined) {
    return { estado, sucesos: [{ tipo: 'no-se-puede', pase: cual, motivo: 'extremo' }] };
  }
  const nuevo = orden.with(lugar, vecino).with(destino, cual);
  if (!mismasDependencias(orden, nuevo, efectos)) {
    return { estado, sucesos: [{ tipo: 'no-se-puede', pase: cual, motivo: 'dependencia' }] };
  }
  return recompilar({ ...estado, orden: nuevo }, tipo, NOMBRE_DE_PASE[cual]);
}

export function reducir(estado: Estado, accion: Accion): Paso {
  switch (accion.tipo) {
    case 'seguir':
      return seguir(estado);
    case 'efecto': {
      const { efecto } = accion;
      const puestos = estado.efectos.includes(efecto);
      const efectos = EFECTOS.filter((uno) => (uno === efecto ? !puestos : estado.efectos.includes(uno)));
      // Los pases que ya estaban conservan el orden que les haya dado el lector.
      const hay = pasesCon(efectos);
      const quedan = estado.orden.filter((uno) => hay.includes(uno));
      const orden = hay.length === quedan.length ? quedan : hay;
      return recompilar(
        { ...estado, efectos, orden, sinBarreras: [] },
        'efecto',
        `${puestos ? 'sin' : 'con'} ${NOMBRE_DE_EFECTO[efecto]}`,
      );
    }
    case 'adelantar':
    case 'retrasar':
      return mover(estado, accion.tipo, accion.pase);
    case 'repartir':
      return recompilar(
        { ...estado, reparto: accion.reparto },
        'repartir',
        NOMBRE_DE_REPARTO[accion.reparto],
      );
    case 'barrera': {
      const { barrera } = accion;
      const { sinBarreras } = estado;
      const nuevas = sinBarreras.includes(barrera)
        ? sinBarreras.filter((una) => una !== barrera)
        : [...sinBarreras, barrera];
      if (!planDe(estado).barreras.some(({ id }) => id === barrera)) {
        return { estado, sucesos: [{ tipo: 'no-hay-barrera' }] };
      }
      return recompilar({ ...estado, sinBarreras: nuevas }, 'barrera', barrera);
    }
  }
}

/** Todo lo que se ejecuta acaba en la pantalla o en el fotograma siguiente, y no falta nada de eso. */
export function soloLoQueSeMira({ pases, declarados }: Plan): boolean {
  const todas = versiones(declarados);
  const necesarios = new Set<IdPase>(
    declarados
      .filter(
        ({ id, escribe }) => id === 'presentar' || escribe.some((uno) => FICHA[uno].vida === 'sobrevive'),
      )
      .map(({ id }) => id),
  );
  // Un `Set` se puede recorrer mientras crece: llega también a los que se añaden por el camino.
  for (const cual of necesarios) {
    for (const { escritor, lectores } of todas) {
      if (escritor !== null && lectores.includes(cual)) necesarios.add(escritor);
    }
  }
  return pases.length === necesarios.size && pases.every(({ id }) => necesarios.has(id));
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'lab10/fotograma',
  iniciar,
  reducir,
  siguiente: ({ fase }) => (fase === 'acabado' ? null : { tipo: 'seguir' }),
  describir,
  reloj: {
    momento: finDe,
    describir: (momento) => `${cifra(momento / 1000, 1)} ms`,
  },
  narrar,
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'ningún pase lee lo que no está escrito entero',
      seCumple: ({ averias }) => averias.length === 0,
      exigible: ({ sinBarreras, configuracion }) =>
        sinBarreras.length === 0 && !configuracion.historiaOlvidada,
    },
    {
      nombre: 'dos recursos que hacen falta a la vez no ocupan las mismas páginas',
      seCumple: (estado) => {
        const { estancias } = planDe(estado);
        return estancias.every((una, cual) => estancias.slice(cual + 1).every((otra) => !chocan(una, otra)));
      },
    },
    {
      nombre: 'la memoria nunca baja de lo que hace falta a la vez en el peor momento',
      seCumple: (estado) => {
        const { pico, minimo, sueltas } = planDe(estado);
        return minimo <= pico && pico <= sueltas;
      },
    },
    {
      nombre: 'se ejecuta todo lo que acaba en la pantalla o en el fotograma siguiente, y nada más',
      seCumple: (estado) => soloLoQueSeMira(planDe(estado)),
    },
  ],
};
