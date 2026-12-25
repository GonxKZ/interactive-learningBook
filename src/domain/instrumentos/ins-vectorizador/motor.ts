/** Un bucle que lee unos sitios más atrás de donde escribe, llevado de varios en varios. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, PiezaViva, RelacionViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';

export const ANCHOS = [1, 2, 4, 8, 16] as const;
export type Ancho = (typeof ANCHOS)[number];

export interface Configuracion {
  /** Cuántos sitios más atrás lee. Con un número negativo, lee más adelante. */
  readonly distancia: number;
  readonly carriles: Ancho;
  readonly cuantos: number;
}

export interface Carril {
  /** De qué sitio del array ha leído. */
  readonly de: number;
  readonly valor: number;
  /** Ese sitio lo escribe esta misma vuelta, y todavía tenía lo de antes. */
  readonly pronto: boolean;
}

export interface Estado extends Configuracion {
  readonly valores: readonly number[];
  /** Lo que quedaría yendo de uno en uno. */
  readonly bien: readonly number[];
  /** El primer sitio que escribe esta vuelta. */
  readonly i: number;
  readonly vuelta: number;
  /** Lo que hay en el registro. Está vacío hasta que se lee. */
  readonly registro: readonly Carril[];
}

export interface Accion {
  readonly tipo: 'lee' | 'escribe';
}

export type Suceso = { readonly piezas: readonly IdPieza[] } & (
  | { readonly tipo: 'lee'; readonly carriles: readonly Carril[] }
  | {
      readonly tipo: 'escribe';
      readonly desde: number;
      readonly escritos: readonly { readonly valor: number; readonly debia: number }[];
    }
  | { readonly tipo: 'nada' }
);

export const primero = ({ distancia }: Configuracion): number => Math.max(0, distancia);
/** El sitio en el que se para el bucle. No llega a escribirlo. */
export const final = ({ distancia, cuantos }: Configuracion): number => cuantos + Math.min(0, distancia);

/** Los que se llevan en esta vuelta. Los que no llenan el registro van de uno en uno. */
export const anchoAhora = (estado: Estado): number =>
  final(estado) - estado.i >= estado.carriles ? estado.carriles : 1;

/** Con distancia, el array empieza lleno de ceros. Si lee hacia delante, con 0, 1, 2 y así. */
const alPrincipio = ({ distancia, cuantos }: Configuracion): readonly number[] =>
  Array.from({ length: cuantos }, (_, sitio) => (distancia > 0 ? 0 : sitio));

export const equivocado = ({ valores, bien, i }: Estado, sitio: number): boolean =>
  sitio < i && valores[sitio] !== bien[sitio];

export const equivocados = (estado: Estado): readonly number[] =>
  estado.valores.flatMap((_, sitio) => (equivocado(estado, sitio) ? [sitio] : []));

function iniciar(configuracion: Configuracion): Estado {
  const valores = alPrincipio(configuracion);
  const bien = [...valores];
  for (let i = primero(configuracion); i < final(configuracion); i += 1)
    bien[i] = (bien[i - configuracion.distancia] ?? 0) + 1;
  return { ...configuracion, valores, bien, i: primero(configuracion), vuelta: 1, registro: [] };
}

function leer(estado: Estado): readonly Carril[] {
  return Array.from({ length: anchoAhora(estado) }, (_, carril) => {
    const de = estado.i - estado.distancia + carril;
    return {
      de,
      valor: estado.valores[de] ?? 0,
      pronto: estado.distancia > 0 && carril >= estado.distancia,
    };
  });
}

function aplicar(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  const vacio = estado.registro.length === 0;
  if (accion.tipo === 'lee' && vacio && estado.i < final(estado)) {
    const registro = leer(estado);
    return { estado: { ...estado, registro }, sucesos: [{ tipo: 'lee', carriles: registro, piezas: [] }] };
  }
  if (accion.tipo === 'escribe' && !vacio) {
    const valores = [...estado.valores];
    const escritos = estado.registro.map(({ valor }, carril) => {
      valores[estado.i + carril] = valor + 1;
      return { valor: valor + 1, debia: estado.bien[estado.i + carril] ?? 0 };
    });
    return {
      estado: {
        ...estado,
        valores,
        registro: [],
        i: estado.i + escritos.length,
        vuelta: estado.vuelta + 1,
      },
      sucesos: [{ tipo: 'escribe', desde: estado.i, escritos, piezas: [] }],
    };
  }
  return { estado, sucesos: [{ tipo: 'nada', piezas: [] }] };
}

/** `a[i - 3] + 1` */
export const loQueLee = ({ distancia }: Configuracion): string =>
  distancia === 0 ? 'a[i]' : `a[i ${distancia > 0 ? '-' : '+'} ${Math.abs(distancia)}]`;

const RAICES: readonly IdPieza[] = ['bucle', 'array', 'registro', 'mal'];

const seguidos = (desde: number, cuantos: number): string => {
  if (cuantos === 1) return `el sitio ${desde}`;
  const ultimo = desde + cuantos - 1;
  return cuantos === 2 ? `los sitios ${desde} y ${ultimo}` : `los sitios del ${desde} al ${ultimo}`;
};

function sitioDelArray(estado: Estado, id: IdPieza, sitio: number): PiezaViva | null {
  const valor = estado.valores[sitio];
  if (valor === undefined || id !== `array/${sitio}`) return null;
  const mal = equivocado(estado, sitio);
  const ancho = estado.registro.length;
  const relaciones: RelacionViva[] = estado.registro.flatMap(({ de }, carril) =>
    de === sitio
      ? [{ tipo: 'copia', hacia: `registro/${carril}`, explicacion: `Lo ha leído el carril ${carril}.` }]
      : [],
  );
  return {
    id,
    padre: 'array',
    nombre: `Sitio ${sitio}`,
    valor: String(valor),
    explicacion: mal
      ? `Tendría que valer ${estado.bien[sitio] ?? 0}.`
      : sitio < primero(estado) || sitio >= final(estado)
        ? 'El bucle no lo escribe.'
        : sitio < estado.i
          ? 'Ya está escrito, y es lo mismo que saldría de uno en uno.'
          : sitio < estado.i + ancho
            ? 'Se va a escribir en esta vuelta.'
            : 'Todavía no se ha escrito.',
    partes: [],
    relaciones,
  };
}

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const base = { id, padre: null, partes: [], relaciones: [] };
  const acabado = estado.i >= final(estado);
  if (id === 'bucle')
    return {
      ...base,
      nombre: 'El bucle',
      valor: acabado ? 'ha acabado' : `i = ${estado.i}`,
      explicacion: `Hace \`a[i] = ${loQueLee(estado)} + 1\` desde el sitio ${primero(estado)} hasta el ${final(estado) - 1}.`,
    };
  if (id === 'array')
    return {
      ...base,
      nombre: 'El array',
      valor: estado.valores.join(' '),
      explicacion:
        estado.distancia > 0 ? 'Empieza lleno de ceros.' : 'En cada sitio empieza habiendo su propio número.',
      partes: estado.valores.map((_, sitio): IdPieza => `array/${sitio}`),
    };
  if (id === 'mal') {
    const cuantos = equivocados(estado).length;
    return {
      ...base,
      nombre: 'Números equivocados',
      valor: String(cuantos),
      explicacion: 'Se comparan con los que salen yendo de uno en uno.',
    };
  }
  if (id === 'registro') {
    const ancho = estado.registro.length;
    return {
      ...base,
      nombre: 'El registro',
      valor: ancho === 0 ? 'vacío' : estado.registro.map(({ valor }) => valor).join(' '),
      explicacion:
        ancho === 0
          ? `Tiene ${estado.carriles === 1 ? 'un carril' : `${estado.carriles} carriles`}.`
          : `Ha leído ${seguidos(estado.registro[0]?.de ?? 0, ancho)}, y va a escribir ${seguidos(estado.i, ancho)}.`,
      partes: Array.from({ length: estado.carriles }, (_, carril): IdPieza => `registro/${carril}`),
    };
  }
  const [raiz = '', parte = ''] = id.split('/');
  const numero = /^\d+$/u.test(parte) ? Number(parte) : -1;
  if (raiz === 'array') return sitioDelArray(estado, id, numero);
  if (raiz !== 'registro' || numero < 0 || numero >= estado.carriles || id !== `registro/${numero}`)
    return null;
  const carril = estado.registro[numero];
  return {
    ...base,
    padre: 'registro',
    nombre: `Carril ${numero}`,
    valor: carril === undefined ? 'vacío' : String(carril.valor),
    explicacion:
      carril === undefined
        ? estado.registro.length > 0
          ? 'Ya no quedan bastantes para llenar el registro, y van de uno en uno.'
          : 'Espera a la siguiente lectura.'
        : carril.pronto
          ? `Ha leído el sitio ${carril.de} antes de que lo escriba el carril ${numero - estado.distancia}, en esta misma vuelta.`
          : `Ha leído el sitio ${carril.de}, y le va a sumar 1.`,
    relaciones:
      carril === undefined
        ? []
        : [
            {
              tipo: 'transforma',
              hacia: `array/${estado.i + numero}`,
              explicacion: 'Ahí va a escribir, con 1 más.',
            },
          ],
  };
}

const todas = (estado: Estado): readonly IdPieza[] =>
  RAICES.flatMap((id) => [id, ...(examinar(estado, id)?.partes ?? [])]);

function reducir(antes: Estado, accion: Accion): Transicion<Estado, Suceso> {
  const { estado, sucesos } = aplicar(antes, accion);
  const piezas = todas(estado).filter((id) => haCambiado(examinar(antes, id), examinar(estado, id)));
  return { estado, sucesos: sucesos.map((suceso) => ({ ...suceso, piezas })) };
}

const lista = (numeros: readonly number[]): string =>
  numeros.length === 1
    ? `el ${numeros[0] ?? ''}`
    : `el ${numeros.slice(0, -1).join(', el ')} y el ${numeros.at(-1) ?? ''}`;

function narrar(suceso: Suceso): string {
  if (suceso.tipo === 'nada') return 'No queda nada que hacer.';
  if (suceso.tipo === 'lee') {
    const { carriles } = suceso;
    const lee = `Lee ${seguidos(carriles[0]?.de ?? 0, carriles.length)}`;
    const pronto = carriles.filter((carril) => carril.pronto).map(({ de }) => de);
    if (pronto.length === 0) return `${lee}.`;
    return pronto.length === 1
      ? `${lee}. El ${pronto[0] ?? 0} lo escribe esta misma vuelta, y aún tiene lo de antes.`
      : `${lee}. ${lista(pronto).replace('el', 'El')} los escribe esta misma vuelta, y aún tienen lo de antes.`;
  }
  const { desde, escritos } = suceso;
  const mal = escritos.flatMap(({ valor, debia }, lugar) => (valor === debia ? [] : [desde + lugar]));
  const escribe = `Suma 1 y escribe ${seguidos(desde, escritos.length)}`;
  if (mal.length === 0) return `${escribe}.`;
  return `${escribe}. ${mal.length === escritos.length && mal.length > 1 ? 'Todos quedan' : `${lista(mal).replace('el', 'El')} ${mal.length === 1 ? 'queda' : 'quedan'}`} mal.`;
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-vectorizador',
  iniciar,
  reducir,
  siguiente: (estado) =>
    estado.registro.length > 0 ? { tipo: 'escribe' } : estado.i < final(estado) ? { tipo: 'lee' } : null,
  describir: ({ tipo }, estado) =>
    tipo === 'lee'
      ? `Lee ${anchoAhora(estado) === 1 ? 'un número' : `${anchoAhora(estado)} números`}`
      : 'Suma 1 y escribe',
  narrar: (suceso) => ({ texto: narrar(suceso), piezas: suceso.piezas }),
  piezas: () => RAICES,
  examinar,
  invariantes: [
    {
      nombre: 'si los carriles no pasan de la distancia, sale lo mismo que de uno en uno',
      seCumple: (estado) =>
        (estado.distancia > 0 && estado.carriles > estado.distancia) || equivocados(estado).length === 0,
    },
    {
      nombre: 'lo que el bucle no escribe se queda como estaba',
      seCumple: (estado) => {
        const antes = alPrincipio(estado);
        return estado.valores.every(
          (valor, sitio) => (sitio >= primero(estado) && sitio < estado.i) || valor === antes[sitio],
        );
      },
    },
  ],
};
