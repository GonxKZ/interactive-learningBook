import { haCambiado } from '../../nucleo/motor.ts';
import type { Invariante, Motor, Transicion } from '../../nucleo/motor.ts';
import { analizar } from './analisis.ts';
import type { Reglas } from './comprobar.ts';
import { examinar, lineasDe, piezas } from './piezas.ts';
import { describir, narrar } from './textos.ts';
import type { Accion, Banda, Configuracion, Estado, Suceso, Variable } from './tipos.ts';

type Paso = Transicion<Estado, Suceso>;

const preparar = (codigo: string, reglas: Reglas, leidas = 0): Estado => ({
  codigo,
  reglas,
  leidas,
  analisis: analizar(codigo, reglas),
});

/** Cómo estaba una variable al acabar una línea. */
const tras = ({ desde, tras: estados }: Variable, linea: number): Variable['tras'][number] | null =>
  estados[linea - desde] ?? null;

/** Otro préstamo de la misma variable que sigue en vigor cuando empieza este. */
const alLado = (bandas: readonly Banda[], banda: Banda): Banda | undefined =>
  bandas.findLast(
    (otra) =>
      otra.de !== null &&
      otra.de === banda.de &&
      otra.desde < banda.desde &&
      otra.hasta > banda.desde &&
      otra.lineas.includes(banda.desde),
  );

/** Lo que pasa al leer una línea, en el orden en que se cuenta. */
function alLeer({ analisis }: Estado, linea: number): readonly Suceso[] {
  const { bandas, fallos, variables, mudanzas, permisos } = analisis;
  const mueren = variables.filter(({ hasta }) => hasta === linea);
  const aqui = fallos.filter(({ seVe }) => seVe === linea);
  return [
    ...variables
      .filter(({ desde }) => desde === linea)
      .map((variable): Suceso => ({ tipo: 'nace', variable })),
    ...variables.flatMap((variable): readonly Suceso[] => {
      const ahora = tras(variable, linea);
      const seMuda = mudanzas.some((una) => una.linea === linea && una.variable === variable.id);
      if (!seMuda || (ahora !== 'movida' && ahora !== 'a medias') || tras(variable, linea - 1) === ahora)
        return [];
      return [{ tipo: 'mueve', variable, aMedias: ahora === 'a medias' }];
    }),
    ...(aqui.length > 0
      ? []
      : permisos
          .filter((permiso) => permiso.linea === linea)
          .map((permiso): Suceso => ({ tipo: 'permite', permiso }))),
    ...bandas
      .filter(({ desde }) => desde === linea)
      .map((banda): Suceso => ({
        tipo: 'presta',
        banda,
        junto: aqui.length > 0 ? null : (alLado(bandas, banda) ?? null),
      })),
    ...aqui.map((fallo): Suceso => ({
      tipo: 'falla',
      fallo,
      banda: bandas.find(({ id }) => id === fallo.banda) ?? null,
    })),
    ...bandas
      .filter(({ desde, hasta, paraSiempre }) => hasta === linea && desde !== linea && !paraSiempre)
      .map((banda): Suceso => ({ tipo: 'acaba', banda })),
    ...(mueren.length === 0
      ? []
      : [
          {
            tipo: 'muere' as const,
            variables: mueren,
            vacias: mueren.filter((variable) => tras(variable, linea - 1) === 'movida'),
          },
        ]),
  ];
}

function leer(estado: Estado): Paso {
  const lineas = lineasDe(estado);
  const { noSeEntiende, fallos } = estado.analisis;
  if (noSeEntiende !== null && estado.leidas < lineas.length)
    return {
      estado: { ...estado, leidas: lineas.length },
      sucesos: [{ tipo: 'no-se-entiende', porque: noSeEntiende, piezas: [] }],
    };
  const siguiente = lineas.findIndex((texto, lugar) => lugar >= estado.leidas && texto.trim() !== '');
  if (siguiente === -1) return { estado, sucesos: [{ tipo: 'todo-leido' }] };
  const linea = siguiente + 1;
  const acaba = lineas.slice(linea).every((texto) => texto.trim() === '');
  const texto = (lineas[siguiente] ?? '').trim();
  return {
    estado: { ...estado, leidas: acaba ? lineas.length : linea },
    sucesos: [
      { tipo: 'lee', linea, texto, piezas: [] },
      ...alLeer(estado, linea),
      ...(acaba ? [{ tipo: 'termina' as const, fallos }] : []),
    ],
  };
}

/** Un programa nuevo se comprueba entero en el momento, y se ve entero. */
function escribir(estado: Estado, codigo: string, reglas: Reglas = estado.reglas): Paso {
  if (codigo === estado.codigo && reglas === estado.reglas) return { estado, sucesos: [{ tipo: 'igual' }] };
  const nuevo = preparar(codigo, reglas, codigo.split('\n').length);
  const { noSeEntiende, fallos } = nuevo.analisis;
  return {
    estado: nuevo,
    sucesos: [
      noSeEntiende === null
        ? { tipo: 'edita', fallos, piezas: [] }
        : { tipo: 'no-se-entiende', porque: noSeEntiende, piezas: [] },
    ],
  };
}

function actuar(estado: Estado, accion: Accion): Paso {
  switch (accion.tipo) {
    case 'leer':
      return leer(estado);
    case 'desde-el-principio':
      return estado.leidas === 0
        ? { estado, sucesos: [{ tipo: 'igual' }] }
        : { estado: { ...estado, leidas: 0 }, sucesos: [{ tipo: 'vuelve', piezas: [] }] };
    case 'escribir':
      return escribir(estado, accion.codigo);
    case 'reglas':
      return escribir(estado, estado.codigo, accion.reglas);
    case 'cambiar-linea':
    case 'quitar-linea':
    case 'subir-linea':
    case 'bajar-linea': {
      const lineas = lineasDe(estado);
      const lugar = accion.linea - 1;
      const suya = lineas[lugar];
      if (suya === undefined) return { estado, sucesos: [{ tipo: 'no-hay-linea', linea: accion.linea }] };
      const otras = lineas.toSpliced(lugar, 1);
      if (accion.tipo === 'quitar-linea') return escribir(estado, otras.join('\n'));
      if (accion.tipo === 'cambiar-linea')
        return escribir(estado, lineas.with(lugar, accion.texto).join('\n'));
      const destino = accion.tipo === 'subir-linea' ? lugar - 1 : lugar + 1;
      if (destino < 0 || destino >= lineas.length)
        return {
          estado,
          sucesos: [{ tipo: 'en-el-borde', linea: accion.linea, borde: destino < 0 ? 'primera' : 'última' }],
        };
      return escribir(estado, otras.toSpliced(destino, 0, suya).join('\n'));
    }
  }
}

/** El primer suceso cita, además de lo suyo, las piezas que cambian y que ningún otro nombra. */
function reducir(estado: Estado, accion: Accion): Paso {
  const { estado: despues, sucesos } = actuar(estado, accion);
  if (despues === estado) return { estado, sucesos };
  const [primero, ...resto] = sucesos;
  if (primero === undefined || !('piezas' in primero)) return { estado: despues, sucesos };
  const citadas = new Set(resto.flatMap((suceso) => narrar(suceso).piezas ?? []));
  const vistas = new Set<string>();
  const cola = [...piezas()];
  for (const id of cola) {
    if (vistas.has(id)) continue;
    vistas.add(id);
    cola.push(...(examinar(estado, id)?.partes ?? []), ...(examinar(despues, id)?.partes ?? []));
  }
  const cambian = [...vistas].filter(
    (id) => !citadas.has(id) && haCambiado(examinar(estado, id), examinar(despues, id)),
  );
  return { estado: despues, sucesos: [{ ...primero, piezas: cambian }, ...resto] };
}

const invariantes: readonly Invariante<Estado>[] = [
  {
    nombre: 'cada fallo por un préstamo se ve en una línea en la que ese préstamo sigue en vigor',
    seCumple: ({ analisis }) =>
      analisis.fallos.every(({ banda, linea, seVe }) => {
        const suya = analisis.bandas.find(({ id }) => id === banda);
        return suya === undefined || suya.lineas.includes(seVe) || suya.lineas.includes(linea);
      }),
  },
  {
    nombre: 'nada de lo que se enseña está más allá de lo que se ha leído',
    seCumple: ({ codigo, leidas }) => leidas >= 0 && leidas <= codigo.split('\n').length,
  },
  {
    nombre: 'en un programa que compila, nadie más usa lo que está prestado en exclusiva',
    seCumple: ({ analisis: { bandas, fallos } }) =>
      fallos.length > 0 ||
      bandas.every(
        (una, lugar) =>
          !una.exclusivo ||
          bandas.every(
            (otra, suyo) =>
              suyo === lugar ||
              otra.sitio !== una.sitio ||
              !otra.lineas.some(
                (linea) => linea !== otra.desde && linea !== una.desde && una.lineas.includes(linea),
              ),
          ),
      ),
  },
];

export const motorDePrestamos: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'lab07/prestamos',
  iniciar: ({ codigo, reglas = 'usos' }) => preparar(codigo, reglas),
  reducir,
  siguiente: (estado) => (estado.leidas < lineasDe(estado).length ? { tipo: 'leer' } : null),
  describir,
  narrar,
  piezas,
  examinar,
  invariantes,
};
