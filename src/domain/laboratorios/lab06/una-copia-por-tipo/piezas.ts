/** Las piezas de la mesa: la definición, los archivos con sus llamadas, las copias y el programa. */
import type { Cifra } from '../../../anatomia/anatomia.ts';
import type { IdPieza } from '../../../compartido/identificadores.ts';
import type { PiezaViva } from '../../nucleo/motor.ts';
import { escribirNumero } from '../comun/bytes.ts';
import { contar } from '../comun/frases.ts';
import {
  bytecodeDeLlamada,
  cajasPorLlamada,
  DESCRIPTOR_DE_JAVA,
  LLAMADAS_DE_JAVA,
  METODO_DE_JAVA,
} from './copias.ts';
import { archivosDe, copiasDe, copiasEnlazadas, sumarBytes, usosCompilados } from './estado.ts';
import type { CopiaHecha, Estado } from './estado.ts';
import { DEFINICIONES, extensionDe, nombreDe, tipoEn } from './nombres.ts';
import { COMPILADORES } from './tipos.ts';
import type { Compilador, Uso } from './tipos.ts';

const bytes = (cuantos: number): string => contar(cuantos, 'byte', 'bytes');
const medida = (nombre: string, valor: string): Cifra => ({ nombre, valor, categoria: 'implementacion' });
const cuenta = (nombre: string, valor: string): Cifra => ({ nombre, valor, categoria: 'ilustracion' });

export const piezas = ({ configuracion }: Estado): readonly IdPieza[] => configuracion.compiladores;

/** La copia a la que va una llamada ya compilada; nula en Java o si todavía no se ha compilado. */
export function copiaQueUsa(estado: Estado, compilador: Compilador, numero: number): CopiaHecha | null {
  const uso = usosCompilados(estado)[numero - 1];
  if (uso === undefined) return null;
  const candidatas = estado.enlazado
    ? copiasEnlazadas(estado, compilador)
    : copiasDe(estado, compilador).filter(({ archivo }) => archivo === null || archivo === uso.archivo);
  return candidatas.find(({ tipo }) => tipo === uso.tipo) ?? null;
}

const usosDe = ({ configuracion }: Estado, archivo: number): readonly number[] =>
  configuracion.usos.flatMap((uso, posicion) => (uso.archivo === archivo ? [posicion + 1] : []));

const LO_QUE_HACE: Readonly<Record<Compilador, string>> = {
  cpp: 'Escribe una copia de la función para cada tipo que se usa. Compila cada archivo por separado, sin saber qué hay en los demás.',
  rust: 'Escribe una copia de la función para cada tipo que se usa. Compila el proyecto entero de una vez y le basta con una por tipo.',
  java: 'Compila la función una sola vez, para cualquier objeto que se pueda comparar, y arregla cada llamada para que encaje.',
};

function examinarCompilador(estado: Estado, compilador: Compilador): PiezaViva {
  const total = estado.configuracion.usos.length;
  const copias = copiasDe(estado, compilador);
  return {
    id: compilador,
    padre: null,
    nombre: nombreDe(compilador),
    valor: estado.enlazado
      ? 'Programa hecho'
      : `${estado.compilados} de ${contar(total, 'llamada', 'llamadas')}`,
    explicacion: LO_QUE_HACE[compilador],
    partes: [
      `${compilador}/definicion`,
      ...archivosDe(estado).map((archivo) => `${compilador}/archivo-${archivo}`),
      ...(compilador === 'rust' && copias.length > 0 ? ['rust/copias'] : []),
      ...(compilador === 'java' ? ['java/maximo'] : []),
      ...(estado.enlazado && compilador !== 'java' ? [`${compilador}/programa`] : []),
      `${compilador}/cuentas`,
    ],
    relaciones: [],
  };
}

const LO_QUE_PIDE: Readonly<Record<Compilador, string>> = {
  cpp: 'Un molde. Hasta que alguien lo usa con un tipo no hay ninguna función, y su código no ocupa nada.',
  rust: 'Un molde con una condición: `T` tiene que poder compararse. Hasta que alguien lo usa con un tipo no hay código.',
  java: 'Esto sí es una función. `T` se cambia por su límite, `Comparable`, y se compila tal cual.',
};

const examinarDefinicion = (compilador: Compilador): PiezaViva => ({
  id: `${compilador}/definicion`,
  padre: compilador,
  nombre: 'La definición de `maximo`',
  valor: `\`${DEFINICIONES[compilador]}\``,
  explicacion: LO_QUE_PIDE[compilador],
  partes: [],
  relaciones:
    compilador === 'java'
      ? [{ tipo: 'transforma', hacia: 'java/maximo', explicacion: 'Se compila una vez.' }]
      : [],
});

function examinarArchivo(estado: Estado, compilador: Compilador, archivo: number): PiezaViva | null {
  const usos = usosDe(estado, archivo);
  if (usos.length === 0) return null;
  const copias = copiasDe(estado, compilador).filter((una) => una.archivo === archivo);
  return {
    id: `${compilador}/archivo-${archivo}`,
    padre: compilador,
    nombre: `Archivo ${archivo}`,
    valor: `\`parte${archivo}.${extensionDe(compilador)}\``,
    explicacion:
      compilador === 'cpp'
        ? 'Se compila solo. Las copias que necesita se escriben aquí dentro, aunque otro archivo tenga las mismas.'
        : 'Lleva sus llamadas. La función que necesitan está en otro sitio, una vez para todos.',
    cifras: [cuenta('Llamadas', String(usos.length)), cuenta('Copias de `maximo`', String(copias.length))],
    partes: [...usos.map((numero) => `${compilador}/uso-${numero}`), ...copias.map(({ id }) => id)],
    relaciones: [],
  };
}

function explicarUso(estado: Estado, compilador: Compilador, { tipo }: Uso, compilado: boolean): string {
  if (!compilado) return 'El compilador todavía no ha llegado a esta línea.';
  if (compilador !== 'java') {
    return estado.enlazado
      ? 'Salta a la copia de su tipo que ha quedado en el programa.'
      : 'Salta a la copia de su tipo. No hay que convertir nada: los argumentos se pasan como en cualquier otra función.';
  }
  return LLAMADAS_DE_JAVA[tipo].sacar === null
    ? 'Un texto ya es un objeto y se pasa tal cual. Al volver, el método solo promete un `Comparable`, y hay que comprobar que es un `String`.'
    : 'El método solo admite objetos. Los dos números se meten en cajas y, al volver, se comprueba de qué clase es la que llega y se saca el número.';
}

function examinarUso(estado: Estado, compilador: Compilador, numero: number): PiezaViva | null {
  const uso = estado.configuracion.usos[numero - 1];
  if (uso === undefined) return null;
  const compilado = numero <= estado.compilados;
  const destino = copiaQueUsa(estado, compilador, numero);
  const deJava = compilador === 'java' && compilado;
  return {
    id: `${compilador}/uso-${numero}`,
    padre: `${compilador}/archivo-${uso.archivo}`,
    nombre: `Llamada ${numero}: \`maximo\` con \`${tipoEn(compilador, uso.tipo)}\``,
    valor: compilado ? 'Compilada' : 'Sin compilar',
    explicacion: explicarUso(estado, compilador, uso, compilado),
    cifras: deJava
      ? [
          medida('Bytecode', bytecodeDeLlamada(uso.tipo).join('; ')),
          medida('Cajas', String(cajasPorLlamada(uso.tipo))),
        ]
      : [],
    partes: [],
    relaciones: [
      ...(destino === null
        ? []
        : [{ tipo: 'apunta', hacia: destino.id, explicacion: 'Salta a esta copia.' } as const]),
      ...(deJava
        ? [{ tipo: 'apunta', hacia: 'java/maximo', explicacion: 'Llama al único método que hay.' } as const]
        : []),
    ],
  };
}

/** La copia de los textos es larga, y además no hace lo mismo en los dos lenguajes. */
const loQueHaceConTextos = (compilador: Compilador): string =>
  compilador === 'cpp'
    ? 'Demasiadas para una línea: compara los textos y hace una copia del que gana'
    : 'Demasiadas para una línea: compara los textos, devuelve el que gana sin copiar sus letras y libera el otro';

function examinarCopia(estado: Estado, compilador: Compilador, hecha: CopiaHecha, padre: IdPieza): PiezaViva {
  const { id, tipo, archivo, copia } = hecha;
  const enPrograma = padre === `${compilador}/programa`;
  const iguales = copiasDe(estado, compilador).filter((una) => una.tipo === tipo);
  const sobra = estado.enlazado && !enPrograma && iguales[0]?.id !== id;
  return {
    id,
    padre,
    nombre: `\`maximo\` para \`${copia.tipo}\`${archivo === null ? '' : `, en el archivo ${archivo}`}${enPrograma ? ', en el programa' : ''}`,
    valor: bytes(copia.bytes),
    explicacion: sobra
      ? 'Otro archivo traía la misma función con el mismo nombre. El enlazador se ha quedado con aquella, y esta no llega al programa.'
      : enPrograma && iguales.length > 1
        ? `Había ${iguales.length} iguales, una por archivo, y ha quedado esta.`
        : `La misma función con \`T\` cambiado por \`${copia.tipo}\`: el compilador ya sabe cómo se compara y cómo se pasa.`,
    cifras: [
      medida('Símbolo', `\`${copia.simbolo}\``),
      medida('Instrucciones', copia.instrucciones?.join('; ') ?? loQueHaceConTextos(compilador)),
    ],
    partes: [],
    relaciones: enPrograma
      ? iguales.slice(0, 1).map((una) => ({
          tipo: 'copia',
          hacia: una.id,
          explicacion: 'Viene de aquí.',
        }))
      : [],
  };
}

function examinarConjunto(
  estado: Estado,
  compilador: Compilador,
  cual: 'copias' | 'programa',
): PiezaViva | null {
  const copias = cual === 'copias' ? copiasDe(estado, compilador) : copiasEnlazadas(estado, compilador);
  if (compilador === 'java' || (cual === 'copias' && (compilador !== 'rust' || copias.length === 0)))
    return null;
  if (cual === 'programa' && !estado.enlazado) return null;
  return {
    id: `${compilador}/${cual}`,
    padre: compilador,
    nombre: cual === 'copias' ? 'Las copias del proyecto' : 'El programa',
    valor: contar(copias.length, 'copia de `maximo`', 'copias de `maximo`'),
    explicacion:
      cual === 'copias'
        ? 'Como `rustc` ve todos los archivos a la vez, sabe que esa copia ya la ha pedido otro y no la repite.'
        : 'Los archivos ya juntos. De cada función solo queda una, y todas las llamadas van a ella.',
    cifras: [medida('Bytes de código', escribirNumero(sumarBytes(copias)))],
    partes: copias.map(({ id }) => id),
    relaciones: [],
  };
}

const examinarMetodo = (): PiezaViva => ({
  id: 'java/maximo',
  padre: 'java',
  nombre: 'El método `maximo`',
  valor: `${bytes(METODO_DE_JAVA.bytes)} de bytecode`,
  explicacion:
    'El único que hay, sirva para el tipo que sirva. Recibe dos `Comparable` y devuelve otro: de `T` no queda nada en las instrucciones.',
  cifras: [
    medida('Descriptor', `\`${DESCRIPTOR_DE_JAVA}\``),
    medida('Bytecode', METODO_DE_JAVA.instrucciones.join('; ')),
  ],
  partes: [],
  relaciones: [],
});

function examinarCuentas(estado: Estado, compilador: Compilador): PiezaViva {
  const copias = copiasDe(estado, compilador);
  const usos = usosCompilados(estado);
  const deJava = compilador === 'java';
  const cajas = usos.reduce((suma, { tipo }) => suma + cajasPorLlamada(tipo), 0);
  const codigo = deJava ? METODO_DE_JAVA.bytes : sumarBytes(copias);
  return {
    id: `${compilador}/cuentas`,
    padre: compilador,
    nombre: 'Las cuentas',
    valor: deJava ? '1 método para todos' : contar(copias.length, 'copia', 'copias'),
    explicacion: deJava
      ? 'El método no crece. Lo que se repite es el trabajo alrededor de cada llamada.'
      : compilador === 'cpp'
        ? 'Cada tipo nuevo cuesta otra copia en cada archivo que lo usa. Las repetidas se tiran al juntar el programa.'
        : 'Cada tipo nuevo cuesta otra copia. Usar dos veces el mismo tipo no cuesta nada más.',
    cifras: [
      cuenta('Llamadas compiladas', String(usos.length)),
      medida(
        deJava ? 'Bytes de bytecode de `maximo`' : 'Bytes de código de `maximo`',
        escribirNumero(codigo),
      ),
      ...(deJava
        ? [
            medida('Cajas por pasada', String(cajas)),
            medida('Comprobaciones por pasada', String(usos.length)),
          ]
        : []),
      ...(estado.enlazado && !deJava
        ? [
            medida(
              'Bytes que quedan en el programa',
              escribirNumero(sumarBytes(copiasEnlazadas(estado, compilador))),
            ),
          ]
        : []),
    ],
    partes: [],
    relaciones: [],
  };
}

/** «uso-3» → 3, si está escrito así. */
function numeroTras(prefijo: string, texto: string): number | null {
  const [, cifras] = new RegExp(`^${prefijo}-([1-9]\\d*)$`, 'u').exec(texto) ?? [];
  return cifras === undefined ? null : Number(cifras);
}

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const [primero = '', grupo, detalle, sobra] = id.split('/');
  const compilador = COMPILADORES.find((uno) => uno === primero);
  if (compilador === undefined || !estado.configuracion.compiladores.includes(compilador)) return null;
  if (sobra !== undefined) return null;
  if (grupo === undefined) return examinarCompilador(estado, compilador);
  if (detalle !== undefined) {
    const padre = `${compilador}/${grupo}`;
    const hecha = [...copiasDe(estado, compilador), ...copiasEnlazadas(estado, compilador)].find(
      (una) => una.id === id,
    );
    return hecha === undefined ? null : examinarCopia(estado, compilador, hecha, padre);
  }
  const archivo = numeroTras('archivo', grupo);
  if (archivo !== null) return examinarArchivo(estado, compilador, archivo);
  const uso = numeroTras('uso', grupo);
  if (uso !== null) return examinarUso(estado, compilador, uso);
  switch (grupo) {
    case 'definicion':
      return examinarDefinicion(compilador);
    case 'copias':
    case 'programa':
      return examinarConjunto(estado, compilador, grupo);
    case 'maximo':
      return compilador === 'java' ? examinarMetodo() : null;
    case 'cuentas':
      return examinarCuentas(estado, compilador);
    default:
      return null;
  }
}
