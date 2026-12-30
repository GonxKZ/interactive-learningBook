/** La pila de una función que se llama a sí misma, guardando el marco en cada llamada o reutilizándolo. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, PiezaViva, RelacionViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { PROGRAMAS, escribir } from './programas.ts';
import type { IdPrograma, Resultado } from './programas.ts';

export interface Configuracion {
  readonly programa: IdPrograma;
  readonly n: number;
  /** Si una llamada de cola reutiliza el marco de quien llama, que es lo que exige Scheme. */
  readonly reutiliza: boolean;
}

export interface Marco {
  readonly funcion: string;
  readonly argumentos: readonly number[];
  /** Ha llamado a otra y espera su resultado. `suma` es lo que le añadirá, o `null` si solo lo va a pasar. */
  readonly espera: { readonly suma: number | null } | null;
}

export interface Estado extends Configuracion {
  readonly pila: readonly Marco[];
  /** Lo que acaba de devolver una función, mientras no lo haya recogido nadie. */
  readonly devuelto: Resultado | null;
  readonly maximo: number;
  readonly fin: 'bien' | 'sin-sitio' | null;
}

export type Accion =
  | { readonly tipo: 'sigue' }
  | { readonly tipo: 'cambia-n'; readonly n: number }
  | { readonly tipo: 'cambia-el-programa'; readonly programa: IdPrograma }
  | { readonly tipo: 'cambia-la-regla'; readonly reutiliza: boolean };

interface ConPiezas {
  readonly piezas: readonly IdPieza[];
}

export type Suceso =
  | ({
      readonly tipo: 'llama';
      readonly quien: Marco;
      readonly nuevo: Marco;
      readonly reutilizado: boolean;
      readonly marcos: number;
    } & ConPiezas)
  | ({ readonly tipo: 'acaba'; readonly quien: Marco; readonly valor: Resultado } & ConPiezas)
  | ({
      readonly tipo: 'recoge';
      readonly quien: Marco;
      readonly llega: Resultado;
      readonly da: Resultado;
    } & ConPiezas)
  | { readonly tipo: 'sin-sitio'; readonly quien: Marco }
  | ({ readonly tipo: 'vuelve-a-empezar' } & ConPiezas)
  | { readonly tipo: 'ya-esta' };

/** Los marcos que caben en la pila del dibujo. */
export const CABEN = 12;
export const N_MAXIMA = 30;

const acotar = (n: number): number =>
  Number.isFinite(n) ? Math.min(N_MAXIMA, Math.max(0, Math.trunc(n))) : 0;

function empezar({ programa, n, reutiliza }: Configuracion): Estado {
  const [justa, { entrada, argumentos }] = [acotar(n), PROGRAMAS[programa]];
  return {
    programa,
    n: justa,
    reutiliza,
    pila: [{ funcion: entrada, argumentos: argumentos(justa), espera: null }],
    devuelto: null,
    maximo: 1,
    fin: null,
  };
}

const llamada = ({ funcion, argumentos }: Marco): string => `\`(${[funcion, ...argumentos].join(' ')})\``;

const marcoDe = (lugar: number): IdPieza => `pila/marco-${lugar}`;

const cuantosMarcos = (n: number): string => (n === 1 ? 'un marco' : `${n} marcos`);

function examinarMarco({ pila, devuelto }: Estado, lugar: number): PiezaViva | null {
  const marco = pila[lugar];
  if (marco === undefined) return null;
  const { espera } = marco;
  const ultimo = lugar === pila.length - 1;
  const relaciones: RelacionViva[] = ultimo
    ? []
    : [
        {
          tipo: 'espera',
          hacia: marcoDe(lugar + 1),
          explicacion:
            typeof espera?.suma === 'number'
              ? `Cuando llegue su resultado, le sumará ${espera.suma}.`
              : 'Cuando llegue su resultado, lo pasará tal cual.',
        },
      ];
  return {
    id: marcoDe(lugar),
    padre: 'pila',
    nombre: `Marco de ${llamada(marco)}`,
    valor:
      espera === null
        ? 'en marcha'
        : espera.suma === null
          ? 'espera, sin nada que hacer después'
          : `espera para sumar ${espera.suma}`,
    explicacion:
      espera === null
        ? 'Es la función que se está ejecutando.'
        : espera.suma === null
          ? 'Guarda sus argumentos y por dónde iba, y no los va a volver a usar. Se podría haber tirado al llamar.'
          : ultimo && devuelto !== null
            ? 'Ya puede hacer la suma que dejó pendiente.'
            : 'Hay que guardarlo. Sin él no se sabría qué número había que sumar.',
    termino: 'marco-de-llamada',
    partes: [],
    relaciones,
  };
}

function examinar(estado: Estado, id: string): PiezaViva | null {
  const lugar = /^pila\/marco-(0|[1-9]\d*)$/u.exec(id)?.[1];
  if (lugar !== undefined) return examinarMarco(estado, Number(lugar));
  const { programa, pila, devuelto, maximo } = estado;
  const suelta = { padre: null, partes: [], relaciones: [] };
  switch (id) {
    case 'codigo': {
      const { titulo, funciones } = PROGRAMAS[programa];
      return {
        ...suelta,
        id,
        nombre: 'El programa',
        valor: Object.values(funciones)
          .map(({ codigo }) => `\`${codigo}\``)
          .join(' y '),
        explicacion: `${titulo}.`,
        relaciones: [{ tipo: 'controla', hacia: 'pila', explicacion: 'Cada llamada necesita un marco.' }],
      };
    }
    case 'pila':
      return {
        ...suelta,
        id,
        nombre: 'La pila',
        ingles: 'stack',
        valor: pila.length === 0 ? 'vacía' : cuantosMarcos(pila.length),
        explicacion: `Un marco por cada llamada que no ha acabado. Como mucho ha habido ${cuantosMarcos(maximo)} a la vez, y caben ${CABEN}.`,
        termino: 'pila',
        partes: pila.map((_, cual) => marcoDe(cual)),
      };
    case 'devuelto':
      return {
        ...suelta,
        id,
        nombre: 'Lo que se acaba de devolver',
        valor: devuelto === null ? 'nada todavía' : `\`${escribir(devuelto)}\``,
        explicacion: 'Lo recoge el marco de más arriba, si queda alguno.',
      };
    default:
      return null;
  }
}

const todas = ({ pila }: Estado): readonly IdPieza[] => [
  'codigo',
  'pila',
  'devuelto',
  ...pila.map((_, lugar) => marcoDe(lugar)),
];

const cambiadas = (antes: Estado, ahora: Estado): readonly IdPieza[] =>
  [...new Set([...todas(antes), ...todas(ahora)])].filter((id) =>
    haCambiado(examinar(antes, id), examinar(ahora, id)),
  );

function seguir(estado: Estado): Transicion<Estado, Suceso> {
  const { pila, programa, reutiliza, devuelto, maximo, fin } = estado;
  const quien = pila.at(-1);
  if (fin !== null || quien === undefined) return { estado, sucesos: [{ tipo: 'ya-esta' }] };
  const debajo = pila.slice(0, -1);
  const terminar = (valor: Resultado): Estado => ({
    ...estado,
    pila: debajo,
    devuelto: valor,
    fin: debajo.length === 0 ? 'bien' : null,
  });

  if (quien.espera !== null && devuelto !== null) {
    const { suma } = quien.espera;
    const da = suma === null || typeof devuelto === 'boolean' ? devuelto : devuelto + suma;
    const siguiente = terminar(da);
    return {
      estado: siguiente,
      sucesos: [{ tipo: 'recoge', quien, llega: devuelto, da, piezas: cambiadas(estado, siguiente) }],
    };
  }

  const [n = 0, llevo = 0] = quien.argumentos;
  const paso = PROGRAMAS[programa].funciones[quien.funcion]?.da(n, llevo) ?? { tipo: 'acaba', valor: 0 };
  if (paso.tipo === 'acaba') {
    const siguiente = terminar(paso.valor);
    return {
      estado: siguiente,
      sucesos: [{ tipo: 'acaba', quien, valor: paso.valor, piezas: cambiadas(estado, siguiente) }],
    };
  }

  const nuevo: Marco = { funcion: paso.funcion, argumentos: paso.argumentos, espera: null };
  const reutilizado = reutiliza && paso.pendiente === null;
  if (!reutilizado && pila.length === CABEN)
    return { estado: { ...estado, fin: 'sin-sitio' }, sucesos: [{ tipo: 'sin-sitio', quien }] };
  const nuevaPila = reutilizado
    ? [...debajo, nuevo]
    : [...debajo, { ...quien, espera: { suma: paso.pendiente } }, nuevo];
  const siguiente = { ...estado, pila: nuevaPila, maximo: Math.max(maximo, nuevaPila.length) };
  return {
    estado: siguiente,
    sucesos: [
      {
        tipo: 'llama',
        quien,
        nuevo,
        reutilizado,
        marcos: nuevaPila.length,
        piezas: cambiadas(estado, siguiente),
      },
    ],
  };
}

function volverAEmpezar(estado: Estado, nueva: Partial<Configuracion>): Transicion<Estado, Suceso> {
  const siguiente = empezar({ ...estado, ...nueva });
  return {
    estado: siguiente,
    sucesos: [{ tipo: 'vuelve-a-empezar', piezas: cambiadas(estado, siguiente) }],
  };
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-llamada-de-cola-en-espacio-constante',
  iniciar: empezar,
  reducir: (estado, accion) => {
    switch (accion.tipo) {
      case 'sigue':
        return seguir(estado);
      case 'cambia-n':
        return volverAEmpezar(estado, { n: accion.n });
      case 'cambia-el-programa':
        return volverAEmpezar(estado, { programa: accion.programa });
      case 'cambia-la-regla':
        return volverAEmpezar(estado, { reutiliza: accion.reutiliza });
    }
  },
  siguiente: ({ fin }) => (fin === null ? { tipo: 'sigue' } : null),
  describir: (accion, { pila, devuelto }) => {
    switch (accion.tipo) {
      case 'cambia-n':
        return `Empieza con ${acotar(accion.n)}`;
      case 'cambia-el-programa':
        return `Pasa a \`${PROGRAMAS[accion.programa].entrada}\``;
      case 'cambia-la-regla':
        return accion.reutiliza ? 'Reutiliza el marco' : 'Guarda todos los marcos';
      case 'sigue': {
        const quien = pila.at(-1);
        if (quien === undefined) return 'No queda ninguna llamada';
        return quien.espera !== null && devuelto !== null
          ? `Sigue ${llamada(quien)}, que esperaba`
          : `Ejecuta ${llamada(quien)}`;
      }
    }
  },
  narrar: (suceso) => {
    switch (suceso.tipo) {
      case 'llama': {
        const { quien, nuevo, reutilizado, marcos, piezas } = suceso;
        const hay = `En la pila hay ${cuantosMarcos(marcos)}.`;
        if (reutilizado)
          return {
            texto: `${llamada(quien)} llama a ${llamada(nuevo)} y no le queda nada por hacer. La llamada usa su mismo marco. ${hay}`,
            piezas,
          };
        const suma = quien.argumentos[0] ?? 0;
        const despues =
          nuevo.funcion === 'suma'
            ? `y tendrá que sumarle ${suma} a lo que dé`
            : 'y se queda esperando, aunque no le queda nada por hacer';
        return { texto: `${llamada(quien)} llama a ${llamada(nuevo)} ${despues}. ${hay}`, piezas };
      }
      case 'acaba':
        return {
          texto: `${llamada(suceso.quien)} ya sabe la respuesta, \`${escribir(suceso.valor)}\`. La devuelve y su marco se va.`,
          piezas: suceso.piezas,
        };
      case 'recoge': {
        const { quien, llega, da, piezas } = suceso;
        return {
          texto:
            typeof quien.espera?.suma === 'number'
              ? `${llamada(quien)} recibe \`${escribir(llega)}\`, le suma ${quien.espera.suma} y devuelve \`${escribir(da)}\`. Su marco se va.`
              : `${llamada(quien)} recibe \`${escribir(llega)}\` y lo devuelve sin tocarlo. Su marco se va.`,
          piezas,
        };
      }
      case 'sin-sitio':
        return {
          texto: `${llamada(suceso.quien)} necesita otro marco y ya hay ${CABEN}, que son los que caben. El programa se para.`,
          piezas: ['pila'],
        };
      case 'vuelve-a-empezar':
        return { texto: 'Se empieza otra vez.', piezas: suceso.piezas };
      case 'ya-esta':
        return { texto: 'No queda ninguna llamada por hacer.' };
    }
  },
  piezas: () => ['codigo', 'pila', 'devuelto'],
  examinar,
  invariantes: [
    {
      nombre: 'si acaba bien, el resultado es el que tiene que ser',
      seCumple: ({ fin, devuelto, programa, n }) =>
        fin !== 'bien' || devuelto === PROGRAMAS[programa].debe(n),
    },
    {
      nombre: 'nunca hay más de un marco',
      seCumple: ({ maximo }) => maximo <= 1,
      exigible: ({ programa, reutiliza }) => reutiliza && programa !== 'suma',
    },
  ],
};
