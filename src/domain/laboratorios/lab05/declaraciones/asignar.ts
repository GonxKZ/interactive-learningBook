/**
 * La actividad de los candados: desde el nombre se llega a una cadena de objetos (`p`, `*p`, `**p`), y en
 * cada uno se intenta escribir. Cada `const` cierra el objeto de su capa y ningún otro.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { cvDe, escribirTipo, esVoid, identidadDe } from '../comun/tipos.ts';
import type { Nombrado, Tipo } from '../comun/tipos.ts';
import type { Lenguaje } from '../comun/lexico.ts';
import { cifrasDe } from './analizar.ts';
import { estudiar, ultimoNombre } from './estudio.ts';
import type { Clases } from './estudio.ts';
import { codigo, noProcede } from './modelo.ts';
import type { Asignando, Maquina } from './modelo.ts';

export interface ObjetoAlcanzable {
  /** Cómo se escribe: `p`, `*p`, `(*p)[0]`. */
  readonly expresion: string;
  readonly tipo: Tipo;
  /** Por qué no se puede escribir en él, o `null` si se puede. */
  readonly cerrado: string | null;
}

/** Los objetos a los que se llega desde un nombre siguiendo sus capas. */
export function objetosDesde(
  nombre: string,
  declarado: Tipo,
  lenguaje: Lenguaje,
  clases: Clases,
): readonly ObjetoAlcanzable[] {
  const objetos: ObjetoAlcanzable[] = [];
  let expresion = nombre;
  let unida = true;
  let tipo: Tipo | null = declarado.clase === 'referencia' ? declarado.a : declarado;
  while (tipo !== null && tipo.clase !== 'funcion' && !esVoid(tipo)) {
    const cerrado = porQueCerrado(tipo, lenguaje, clases, unida ? expresion : `(${expresion})`);
    objetos.push({ expresion, tipo, cerrado });
    if (tipo.clase === 'puntero') {
      expresion = `*${expresion}`;
      unida = false;
      tipo = tipo.a;
    } else if (tipo.clase === 'array') {
      expresion = `${unida ? expresion : `(${expresion})`}[0]`;
      unida = true;
      tipo = tipo.de;
    } else tipo = null;
  }
  return objetos;
}

const esClase = (tipo: Tipo): boolean => tipo.clase === 'nombrado' && tipo.clave !== 'enum';

/** Un objeto que no es `const` tampoco se cambia entero si no se puede cambiar uno de sus miembros. */
function porSuClase(tipo: Nombrado, { candados }: Clases, expresion: string): string | null {
  // De la biblioteca, el único de los que se conocen aquí que no se asigna de ninguna manera.
  if (tipo.nombre === 'std::mutex') return 'su clase no deja asignarlo: su `operator=` está borrado';
  const candado = candados.get(identidadDe(tipo));
  if (candado === undefined) return null;
  const { miembro, causa, libre } = candado;
  if (causa === 'operador') {
    return miembro === ''
      ? 'su clase no deja asignarlo: su `operator=` está borrado'
      : `lleva dentro ${codigo(miembro)}, y su clase no deja asignarlo`;
  }
  if (miembro === '') return 'lleva dentro un relleno sin nombre que es `const`';
  const porque =
    causa === 'const' ? 'que es `const`' : 'que es una referencia y siempre nombra al mismo objeto';
  const salida = libre === null ? '' : `. En ${codigo(`${expresion}.${libre}`)} sí se puede`;
  return `lleva dentro ${codigo(miembro)}, ${porque}${salida}`;
}

function porQueCerrado(tipo: Tipo, lenguaje: Lenguaje, clases: Clases, expresion: string): string | null {
  if (tipo.clase === 'array') return 'un array no se asigna entero, solo elemento a elemento';
  const cv = cvDe(tipo);
  if (cv.includes('const')) return 'ese `const` lo cierra';
  if (tipo.clase === 'nombrado' && !tipo.completo && !clases.completas.has(identidadDe(tipo)))
    return `de ${codigo(tipo.nombre)} solo se conoce el nombre`;
  // Las clases se asignan con su `operator=`, que por omisión no admite un objeto `volatile`.
  if (lenguaje === 'cpp' && esClase(tipo) && cv.includes('volatile')) {
    return 'el `operator=` de su clase no admite objetos `volatile`';
  }
  return tipo.clase === 'nombrado' ? porSuClase(tipo, clases, expresion) : null;
}

/** Los objetos a los que se llega desde el último nombre que declara un texto. */
export function objetosDelTexto(texto: string, lenguaje: Lenguaje): readonly ObjetoAlcanzable[] {
  const estudio = estudiar(texto, lenguaje);
  const nombre = ultimoNombre(estudio);
  const tipo = nombre?.declarado.lectura.tipo ?? null;
  return nombre === null || tipo === null
    ? []
    : objetosDesde(nombre.declarado.nombre, tipo, lenguaje, estudio.clases);
}

const objetosDe = ({ texto, lenguaje }: Asignando) => objetosDelTexto(texto, lenguaje);

const enumerar = (nombres: readonly string[]): string => nombres.join(', ').replace(/, ([^,]*)$/u, ' y $1');

const idDe = (posicion: number): IdPieza => `objeto-${posicion + 1}`;

function intentar(estado: Asignando, posicion: number) {
  const objeto = objetosDe(estado)[posicion];
  if (objeto === undefined) return noProcede('Desde ese nombre no se llega a ningún otro objeto.');
  if (estado.probados.includes(posicion))
    return noProcede(`Ya has intentado escribir en ${codigo(objeto.expresion)}.`);
  const { expresion, cerrado } = objeto;
  return {
    procede: true,
    estado: { ...estado, probados: [...estado.probados, posicion] },
    texto:
      cerrado === null
        ? `${codigo(`${expresion} = …;`)} compila: en ese objeto se puede escribir.`
        : `${codigo(`${expresion} = …;`)} no compila: ${codigo(expresion)} es de tipo ${codigo(escribirTipo(objeto.tipo, '', { lenguaje: estado.lenguaje }))}, y ${cerrado}.`,
    tocadas: [idDe(posicion), 'declaracion'],
  } as const;
}

export const asignando: Maquina<Asignando> = {
  aplicar: (estado, accion) => {
    if (accion.tipo === 'elegir')
      return intentar(estado, Number(/^objeto-([1-9]\d*)$/u.exec(accion.pieza)?.[1]) - 1);
    if (accion.tipo !== 'seguir' && accion.tipo !== 'terminar')
      return noProcede('Aquí se intenta escribir en los objetos a los que llega el nombre.');
    const pendientes = objetosDe(estado).flatMap((_, posicion) =>
      estado.probados.includes(posicion) ? [] : [posicion],
    );
    const [primero] = pendientes;
    if (primero === undefined) {
      return noProcede(
        estado.probados.length === 0
          ? 'Desde ese nombre no se llega a ningún objeto en el que escribir.'
          : 'Ya has probado con todos los objetos.',
      );
    }
    if (accion.tipo === 'seguir') return intentar(estado, primero);
    const abiertos = objetosDe(estado).filter(({ cerrado }) => cerrado === null);
    return {
      procede: true,
      estado: { ...estado, probados: [...estado.probados, ...pendientes] },
      texto:
        abiertos.length === 0
          ? 'Probados todos: no se puede escribir en ninguno.'
          : `Probados todos. Se puede escribir en ${enumerar(abiertos.map(({ expresion }) => codigo(expresion)))}.`,
      tocadas: ['declaracion', ...pendientes.map(idDe)],
    };
  },
  siguiente: (estado) => {
    const posicion = objetosDe(estado).findIndex((_, cual) => !estado.probados.includes(cual));
    return posicion === -1 ? null : { tipo: 'elegir', pieza: idDe(posicion) };
  },
  describir: (accion, estado) => {
    if (accion.tipo === 'terminar') return 'Probar con todos los que faltan';
    if (accion.tipo === 'seguir') return 'Probar con el objeto siguiente';
    if (accion.tipo !== 'elegir') return 'Escribir una capa';
    const objeto = objetosDe(estado)[Number(/^objeto-([1-9]\d*)$/u.exec(accion.pieza)?.[1]) - 1];
    return objeto === undefined ? 'Probar con otro objeto' : `Probar ${codigo(`${objeto.expresion} = …;`)}`;
  },
  piezas: () => ['declaracion'],
  examinar: (estado, id) => {
    const objetos = objetosDe(estado);
    if (id === 'declaracion') {
      return {
        id,
        padre: null,
        nombre: 'La declaración',
        valor: `${estado.probados.length} de ${objetos.length} objetos probados`,
        explicacion: `En ${codigo(estado.texto.split('\n').at(-1) ?? '')}, cada capa lleva a un objeto distinto, y cada uno tiene su propio permiso para cambiar.`,
        partes: objetos.map((_, posicion) => idDe(posicion)),
        relaciones: [],
      };
    }
    return unObjeto(estado, objetos, id);
  },
};

function unObjeto(
  { probados, lenguaje }: Asignando,
  objetos: readonly ObjetoAlcanzable[],
  id: IdPieza,
): PiezaViva | null {
  const posicion = Number(/^objeto-([1-9]\d*)$/u.exec(id)?.[1]) - 1;
  const objeto = objetos[posicion];
  if (objeto === undefined) return null;
  const { expresion, tipo, cerrado } = objeto;
  const probado = probados.includes(posicion);
  const sigue = objetos[posicion + 1];
  return {
    id,
    padre: 'declaracion',
    nombre: `El objeto ${codigo(expresion)}`,
    valor: probado ? (cerrado === null ? 'Se puede escribir' : 'No se puede escribir') : 'Sin probar',
    explicacion: `Es de tipo ${codigo(escribirTipo(tipo, '', { lenguaje }))}.${probado && cerrado !== null ? ` No se puede escribir en él porque ${cerrado}.` : ''}`,
    ...cifrasDe(tipo),
    partes: [],
    relaciones:
      sigue === undefined
        ? []
        : [
            tipo.clase === 'array'
              ? {
                  tipo: 'posee',
                  hacia: idDe(posicion + 1),
                  explicacion: 'El primer elemento está dentro del array.',
                }
              : {
                  tipo: 'apunta',
                  hacia: idDe(posicion + 1),
                  explicacion: 'Guarda su dirección. El `const` de uno no dice nada del otro.',
                },
          ],
  };
}
