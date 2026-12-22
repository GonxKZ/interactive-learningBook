/** Todo lo que se puede señalar: el programa línea a línea y, en cada lenguaje, sus variables, objetos y cuentas. */
import type { PiezaViva, RelacionViva } from '../../nucleo/motor.ts';
import { codigo, contar, enCeldas, enObjetos, enumerar } from '../comun/lenguaje.ts';
import { escribirPrograma } from './codigo.ts';
import { conjuntosDe } from './conjuntos.ts';
import type { Conjuntos } from './conjuntos.ts';
import { buscar, ocupadas, sujeta } from './ejecucion.ts';
import { contarError, EXPLICACION_DE_ERROR, leerInstruccion, NOMBRE_DE_LENGUAJE } from './textos.ts';
import type {
  Ejecucion,
  Estado,
  Hecho,
  Lenguaje,
  Objeto,
  Puntero,
  Trabajo,
  Variable,
  Vinculo,
} from './tipos.ts';

type Resto = Omit<PiezaViva, 'id' | 'padre'>;

// ----------------------------------------------------------------------------------- El programa

const PREFIJO_DE_LINEA = 'programa/';

function verPrograma({ programa, siguiente, terminado }: Estado): Resto {
  const cuantas = contar(programa.length, 'línea', 'líneas');
  return {
    nombre: 'Programa',
    valor: terminado
      ? `${cuantas}, terminado`
      : siguiente < programa.length
        ? `${cuantas}, y toca la ${siguiente + 1}`
        : `${cuantas}, y se cierra \`main\``,
    explicacion:
      'El mismo programa en todos los lenguajes. Cada línea se escribe como se escribiría en cada uno.',
    partes: programa.map((_, numero) => `${PREFIJO_DE_LINEA}${numero}`),
    relaciones: [],
  };
}

function verLinea(estado: Estado, numero: number): Resto | null {
  const { programa, reglas, siguiente, ejecuciones, errores } = estado;
  const instruccion = programa[numero];
  if (instruccion === undefined) return null;
  const suyos = errores.filter((error) => error.instruccion === numero);
  const estadoDeLinea = numero < siguiente ? 'Hecha' : numero === siguiente ? 'Es la que toca' : 'Por hacer';
  return {
    nombre: `Línea ${numero + 1}`,
    valor: estadoDeLinea,
    explicacion: [
      `En esta línea ${leerInstruccion(instruccion)}.`,
      ...suyos.map(
        ({ codigo: cual, variable }) =>
          `\`rustc\` la rechaza con ${cual}: ${EXPLICACION_DE_ERROR[cual](codigo(variable))}.`,
      ),
    ].join(' '),
    cifras: ejecuciones.flatMap(({ lenguaje }) => {
      const escrita = escribirPrograma(lenguaje, reglas, programa)[numero];
      return typeof escrita === 'string'
        ? [
            {
              nombre: NOMBRE_DE_LENGUAJE[lenguaje],
              valor: codigo(escrita),
              categoria: 'norma' as const,
            },
          ]
        : [];
    }),
    partes: [],
    relaciones: [],
  };
}

// ------------------------------------------------------------------------------------ Cada lenguaje

const MANERA: Readonly<Record<Lenguaje, string>> = {
  c: 'La memoria se devuelve a mano, con `free`. Un puntero es una dirección, y nada en él dice quién tiene que liberarla.',
  cpp: 'Cada objeto tiene un dueño, o varios que llevan la cuenta. Cuando desaparece el último, el destructor se ejecuta en ese mismo momento.',
  java: 'Nadie libera nada. De vez en cuando un recolector sale de las variables, sigue los punteros y se queda con lo que encuentra.',
  python:
    'Cada objeto lleva la cuenta de los punteros que lo sujetan y desaparece cuando llega a cero. Para los ciclos hay además un recolector.',
  rust: 'Los dueños son los mismos que en C++, pero el compilador comprueba antes de ejecutar que nadie use lo que ya no está.',
};

function verLenguaje(estado: Estado, ejecucion: Ejecucion): Resto {
  const { lenguaje, objetos, marcos, fallo } = ejecucion;
  const errores = lenguaje === 'rust' ? estado.errores : [];
  const cuantos = objetos.filter(({ ocupa }) => ocupa).length;
  return {
    nombre: NOMBRE_DE_LENGUAJE[lenguaje],
    valor:
      errores.length > 0
        ? `No compila: ${[...new Set(errores.map(({ codigo: cual }) => cual))].join(', ')}`
        : `${fallo === null ? '' : 'Parado con '}${enObjetos(cuantos)} en memoria, ${enCeldas(ocupadas(ejecucion))}`,
    explicacion:
      errores.length > 0
        ? `El compilador lo rechaza: ${errores.map(contarError).join('; ')}.`
        : MANERA[lenguaje],
    partes: [
      ...marcos.map((_, numero) => `${lenguaje}/marco-${numero}`),
      ...objetos.map(({ id }) => `${lenguaje}/objeto-${id}`),
      `${lenguaje}/conjuntos`,
      `${lenguaje}/trabajo`,
    ],
    relaciones: [],
  };
}

function verMarco({ lenguaje, marcos }: Ejecucion, numero: number): Resto | null {
  const marco = marcos[numero];
  if (marco === undefined) return null;
  return {
    nombre: numero === 0 ? 'Variables de `main`' : `Variables del bloque ${numero}`,
    valor: contar(marco.length, 'variable', 'variables'),
    explicacion:
      numero === 0
        ? 'Duran lo que dura el programa.'
        : lenguaje === 'python'
          ? 'Python no tiene bloques: al acabar, el programa las borra con `del`.'
          : 'Se acaban al cerrar la llave.',
    partes: marco.map(({ nombre }) => `${lenguaje}/variable-${nombre}`),
    relaciones: [],
  };
}

/** Qué consigue un puntero que sujeta. En un ciclo al que nadie llega, ni Java ni Python se quedan con el objeto. */
function porQueSujeta(lenguaje: Lenguaje, objeto: string): string {
  if (lenguaje === 'java') return `Mientras el programa pueda llegar a ${objeto} por aquí, no se libera.`;
  if (lenguaje === 'python') return `Mientras exista, el contador de ${objeto} no llega a cero.`;
  return `Mientras exista, ${objeto} no se libera.`;
}

function relacionDe({ lenguaje }: Ejecucion, { objeto, vinculo }: Puntero): RelacionViva {
  const manda = sujeta(lenguaje, vinculo);
  const esDueno = manda && (lenguaje === 'cpp' || lenguaje === 'rust');
  return {
    tipo: esDueno ? 'posee' : 'apunta',
    hacia: `${lenguaje}/objeto-${objeto}`,
    explicacion: manda
      ? porQueSujeta(lenguaje, codigo(objeto))
      : `Lleva a ${codigo(objeto)}, pero no impide que se libere.`,
  };
}

/** Cómo se llama en cada lenguaje un puntero de cada clase. */
const TIPO: Readonly<Record<Lenguaje, Readonly<Record<Vinculo, string>>>> = {
  c: { unico: 'Nodo *', compartido: 'Nodo *', debil: 'Nodo *', prestado: 'Nodo *' },
  cpp: {
    unico: 'std::unique_ptr',
    compartido: 'std::shared_ptr',
    debil: 'std::weak_ptr',
    prestado: 'Nodo *',
  },
  java: { unico: 'Nodo', compartido: 'Nodo', debil: 'WeakReference', prestado: 'Nodo' },
  python: { unico: 'Nodo', compartido: 'Nodo', debil: 'weakref.ref', prestado: 'Nodo' },
  rust: { unico: 'Box', compartido: 'Rc', debil: 'Weak', prestado: '&Nodo' },
};

const PARA_QUE: Readonly<Record<Vinculo, string>> = {
  unico: 'Es el único dueño de su objeto: cuando desaparezca, el objeto se irá con él.',
  compartido: 'Es uno de los dueños de su objeto, que dura hasta que desaparece el último.',
  debil: 'Mira un objeto sin sujetarlo. Antes de usarlo hay que comprobar que sigue ahí.',
  prestado: 'Lleva a un objeto que es de otro.',
};

function explicarPuntero({ lenguaje }: Ejecucion, vinculo: Vinculo): string {
  switch (lenguaje) {
    case 'c':
      return 'Es una dirección. C no sabe si hay que liberar lo que hay en ella ni si ya se liberó.';
    case 'java':
    case 'python':
      return vinculo === 'debil'
        ? PARA_QUE.debil
        : 'Es una referencia corriente: mientras se llegue a ella, su objeto sigue.';
    case 'cpp':
    case 'rust':
      return PARA_QUE[vinculo];
  }
}

function verPuntero(ejecucion: Ejecucion, nombre: string, vinculo: Vinculo, puntero: Puntero | null): Resto {
  const objeto = puntero === null ? undefined : buscar(ejecucion, puntero.objeto);
  const nada = ejecucion.lenguaje === 'rust' && vinculo !== 'debil' ? 'Sin valor' : 'No lleva a ninguno';
  return {
    nombre,
    valor:
      objeto === undefined
        ? nada
        : objeto.destruido
          ? `Al sitio donde estaba ${codigo(objeto.id)}`
          : `A ${codigo(objeto.id)}`,
    explicacion: explicarPuntero(ejecucion, vinculo),
    cifras: [{ nombre: 'Tipo', valor: codigo(TIPO[ejecucion.lenguaje][vinculo]), categoria: 'norma' }],
    partes: [],
    relaciones: puntero === null ? [] : [relacionDe(ejecucion, puntero)],
  };
}

const verVariable = (ejecucion: Ejecucion, { nombre, vinculo, puntero }: Variable): Resto =>
  verPuntero(ejecucion, `Variable ${codigo(nombre)}`, vinculo, puntero);

function explicarObjeto(ejecucion: Ejecucion, { id, ocupa, destruido, cuentas, bloque }: Objeto): string {
  if (!ocupa) {
    return bloque
      ? 'Su memoria ya se devolvió. Queda su bloque de control, porque algún puntero débil todavía lo mira.'
      : 'Su memoria ya se devolvió. Se queda aquí dibujado para que se vea quién sigue apuntando a él.';
  }
  if (destruido) {
    return (cuentas?.debiles ?? 0) > 0
      ? 'Su destructor ya se ha ejecutado y no se puede usar, pero su memoria no se devuelve hasta que desaparezca el último puntero débil.'
      : 'Su destructor ya se ha ejecutado. Falta devolver su memoria.';
  }
  if (ejecucion.perdidos.includes(id)) {
    return ejecucion.lenguaje === 'java' || ejecucion.lenguaje === 'python'
      ? 'El programa ya no puede llegar a él, y ocupa memoria hasta que pase un recolector.'
      : 'El programa ya no puede llegar a él y nadie lo va a liberar: es una fuga.';
  }
  return 'Un nodo con dos punteros. Está en memoria y se puede usar.';
}

function valorDeObjeto({ lenguaje, perdidos }: Ejecucion, { id, tamano, ocupa, destruido }: Objeto): string {
  if (!ocupa) return 'Liberado';
  if (destruido) return 'Destruido, con su memoria sin devolver';
  const como = !perdidos.includes(id)
    ? 'Al alcance'
    : lenguaje === 'java' || lenguaje === 'python'
      ? 'Basura'
      : 'Perdido';
  return `${como}, ${enCeldas(tamano)}`;
}

function verObjeto(estado: Estado, ejecucion: Ejecucion, objeto: Objeto): Resto {
  const { id, archivo, cuentas, ocupa, campos } = objeto;
  const id_ = `${ejecucion.lenguaje}/objeto-${id}`;
  return {
    nombre: `Objeto ${codigo(id)}`,
    valor: valorDeObjeto(ejecucion, objeto),
    explicacion: explicarObjeto(ejecucion, objeto),
    ...(archivo === 'sin-archivo'
      ? {}
      : {
          cifras: [
            {
              nombre: 'Archivo',
              valor: archivo === 'abierto' ? 'Abierto' : 'Cerrado',
              categoria: 'ilustracion',
            },
          ],
        }),
    partes: ocupa
      ? [
          ...campos.map((_, campo) => `${id_}/${estado.reglas.clase[campo]?.nombre ?? ''}`),
          ...(cuentas === null ? [] : [`${id_}/cuentas`]),
        ]
      : [],
    relaciones: [],
  };
}

function verCuentas({ lenguaje }: Ejecucion, { id, cuentas }: Objeto): Resto | null {
  if (cuentas === null) return null;
  const conDebiles = lenguaje !== 'python';
  return {
    nombre: `${conDebiles ? 'Contadores' : 'Contador de referencias'} de ${codigo(id)}`,
    ingles: conDebiles ? 'control block' : 'reference count',
    valor: conDebiles
      ? `${contar(cuentas.fuertes, 'fuerte', 'fuertes')} y ${contar(cuentas.debiles, 'débil', 'débiles')}`
      : String(cuentas.fuertes),
    explicacion: conDebiles
      ? 'Cuando los fuertes llegan a cero se destruye el objeto. Cuando además no queda ninguno débil se devuelve la memoria de los contadores.'
      : 'Cuando llega a cero, el objeto se destruye en ese momento. En CPython vive en la cabecera del objeto.',
    partes: [],
    relaciones: [],
  };
}

const CONJUNTOS: Readonly<
  Record<keyof Conjuntos, { readonly nombre: string; readonly explicacion: string }>
> = {
  usara: {
    nombre: 'Lo que todavía va a usar',
    explicacion:
      'Los objetos que se leen en las líneas que quedan. Ningún lenguaje lo sabe: haría falta adivinar el futuro.',
  },
  alcanza: {
    nombre: 'Lo que puede alcanzar',
    explicacion:
      'Los objetos a los que se llega desde las variables. Un recolector que sigue punteros conserva justo esto.',
  },
  sujetan: {
    nombre: 'Lo que alguien sujeta',
    explicacion:
      'Los objetos con un dueño o con el contador por encima de cero. Un ciclo se queda aquí aunque nadie llegue a él.',
  },
  ocupan: {
    nombre: 'Lo que ocupa memoria',
    explicacion:
      'Los objetos cuyas celdas no se han devuelto. Lo que está aquí y no va a usarse es memoria perdida, tenga o no solución.',
  },
};
const CUALES = ['usara', 'alcanza', 'sujetan', 'ocupan'] as const;

const NADIE_SUJETA: Readonly<Partial<Record<Lenguaje, string>>> = {
  c: 'En C ningún puntero sujeta nada: que un objeto siga o no depende de quién llame a `free`.',
  java: 'Java no lleva esta cuenta: solo mira a qué se puede llegar.',
};

const verConjuntos = ({ lenguaje }: Ejecucion, conjuntos: Conjuntos): Resto => ({
  nombre: 'Cuatro conjuntos',
  valor:
    conjuntos.ocupan.length === 0
      ? 'Vacíos'
      : `${enObjetos(conjuntos.ocupan.length)} en memoria, ${conjuntos.usara.length} por usar`,
  explicacion:
    'Si los cuatro coincidieran siempre, liberar sería fácil. Cada lenguaje se fía de uno distinto.',
  partes: CUALES.map((cual) => `${lenguaje}/conjuntos/${cual}`),
  relaciones: [],
});

function verConjunto({ lenguaje }: Ejecucion, conjuntos: Conjuntos, cual: keyof Conjuntos): Resto {
  const { nombre, explicacion } = CONJUNTOS[cual];
  const suyos = conjuntos[cual];
  return {
    nombre,
    valor: suyos.length === 0 ? 'Ninguno' : enumerar(suyos),
    explicacion: cual === 'sujetan' ? (NADIE_SUJETA[lenguaje] ?? explicacion) : explicacion,
    partes: [],
    relaciones: [],
  };
}

const COSTE: readonly (readonly [keyof Trabajo, string])[] = [
  ['pedidas', 'Peticiones de memoria'],
  ['liberadas', 'Devoluciones una a una'],
  ['cambiosDeContador', 'Cambios de contador'],
  ['recorridos', 'Objetos recorridos'],
];

const verTrabajo = ({ trabajo }: Ejecucion): Resto => ({
  nombre: 'Lo que cuesta',
  valor: COSTE.map(([cual]) => trabajo[cual]).join(' · '),
  explicacion:
    'Lo que ha tenido que hacer este lenguaje para administrar la memoria, contado en operaciones. No es tiempo: un cambio de contador cuesta mucho menos que pedir memoria.',
  cifras: COSTE.map(([cual, nombre]) => ({ nombre, valor: String(trabajo[cual]), categoria: 'ilustracion' })),
  partes: [],
  relaciones: [],
});

/** Las piezas de un lenguaje a las que puede afectar un hecho. */
export function piezasDeUnHecho(lenguaje: Lenguaje, hecho: Hecho): readonly string[] {
  switch (hecho.tipo) {
    case 'cuenta':
      return [`${lenguaje}/objeto-${hecho.objeto}/cuentas`];
    case 'cambia-de-dueno':
      return [`${lenguaje}/variable-${hecho.de}`];
    case 'destruye':
    case 'libera':
    case 'libera-el-bloque':
      return [`${lenguaje}/objeto-${hecho.objeto}`];
    case 'se-pierden':
      return hecho.objetos.map((id) => `${lenguaje}/objeto-${id}`);
    case 'recolecta':
      return hecho.liberados.map((id) => `${lenguaje}/objeto-${id}`);
    case 'falla':
      return [lenguaje];
    case 'apunta':
    case 'deja':
    case 'retiene':
    case 'lee':
    case 'lee-nada':
      return [];
  }
}

// --------------------------------------------------------------------------------- Todas las piezas

/** Las piezas de un lenguaje, cada una con su padre. */
function deLenguaje(
  estado: Estado,
  ejecucion: Ejecucion,
): readonly (readonly [string, string | null, () => Resto | null])[] {
  const { lenguaje, marcos, objetos } = ejecucion;
  let calculados: Conjuntos | null = null;
  const conjuntos = (): Conjuntos => (calculados ??= conjuntosDe(estado, ejecucion));
  return [
    [lenguaje, null, () => verLenguaje(estado, ejecucion)],
    ...marcos.flatMap((marco, numero): (readonly [string, string, () => Resto | null])[] => [
      [`${lenguaje}/marco-${numero}`, lenguaje, () => verMarco(ejecucion, numero)],
      ...marco.map((una): readonly [string, string, () => Resto] => [
        `${lenguaje}/variable-${una.nombre}`,
        `${lenguaje}/marco-${numero}`,
        () => verVariable(ejecucion, una),
      ]),
    ]),
    ...objetos.flatMap((objeto): (readonly [string, string, () => Resto | null])[] => {
      const id = `${lenguaje}/objeto-${objeto.id}`;
      const partes: (readonly [string, string, () => Resto | null])[] = objeto.ocupa
        ? [
            ...estado.reglas.clase.map(
              ({ nombre, vinculo }, campo): readonly [string, string, () => Resto] => [
                `${id}/${nombre}`,
                id,
                () =>
                  verPuntero(
                    ejecucion,
                    `Campo ${codigo(`${objeto.id}.${nombre}`)}`,
                    vinculo,
                    objeto.campos[campo] ?? null,
                  ),
              ],
            ),
            ...(objeto.cuentas === null
              ? []
              : [[`${id}/cuentas`, id, () => verCuentas(ejecucion, objeto)] as const]),
          ]
        : [];
      return [[id, lenguaje, () => verObjeto(estado, ejecucion, objeto)], ...partes];
    }),
    [`${lenguaje}/conjuntos`, lenguaje, () => verConjuntos(ejecucion, conjuntos())],
    ...CUALES.map((cual): readonly [string, string, () => Resto] => [
      `${lenguaje}/conjuntos/${cual}`,
      `${lenguaje}/conjuntos`,
      () => verConjunto(ejecucion, conjuntos(), cual),
    ]),
    [`${lenguaje}/trabajo`, lenguaje, () => verTrabajo(ejecucion)],
  ];
}

export const piezas = ({ ejecuciones }: Estado): readonly string[] => [
  'programa',
  ...ejecuciones.map(({ lenguaje }) => lenguaje),
];

export function examinar(estado: Estado, id: string): PiezaViva | null {
  if (id === 'programa') return { id, padre: null, ...verPrograma(estado) };
  if (id.startsWith(PREFIJO_DE_LINEA)) {
    const linea = verLinea(estado, Number(id.slice(PREFIJO_DE_LINEA.length)));
    return linea === null ? null : { id, padre: 'programa', ...linea };
  }
  const [lenguaje] = id.split('/');
  const ejecucion = estado.ejecuciones.find((una) => una.lenguaje === lenguaje);
  if (ejecucion === undefined) return null;
  const [, padre = null, ver] = deLenguaje(estado, ejecucion).find(([suyo]) => suyo === id) ?? [];
  const resto = ver?.() ?? null;
  return resto === null ? null : { id, padre, ...resto };
}
