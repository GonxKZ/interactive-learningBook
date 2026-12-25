/** El algoritmo de Milner sobre el programa que escriba el lector, una igualdad cada vez, y al final lo ejecuta. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, PiezaViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { ejecutar } from './ejecuta.ts';
import type { Resultado } from './ejecuta.ts';
import { escribir, leer } from './programa.ts';
import type { Nodo } from './programa.ts';
import { comoEnMl, entero, escribirTipo, sueltas } from './tipos.ts';
import type { Choque, Tipo } from './tipos.ts';
import { recorrer } from './traza.ts';
import type { Conocido, Igualdad, Paso } from './traza.ts';

export interface Configuracion {
  readonly programa: string;
  /** Si en un `let` solo quedan libres las letras de lo que ya es un valor. */
  readonly restriccion: boolean;
}

export interface Estado extends Configuracion {
  /** Cuántos pasos se han dado. El último es ejecutar el programa. */
  readonly hechos: number;
}

export type Accion =
  | { readonly tipo: 'sigue' }
  | { readonly tipo: 'escribe'; readonly programa: string }
  | { readonly tipo: 'cambia-la-restriccion' };

interface ConPiezas {
  readonly piezas: readonly IdPieza[];
}

export type Suceso =
  | ({ readonly tipo: 'averigua'; readonly paso: Paso } & ConPiezas)
  | ({ readonly tipo: 'ejecuta'; readonly resultado: Resultado; readonly conTipo: boolean } & ConPiezas)
  | ({ readonly tipo: 'empieza-otro'; readonly programa: string } & ConPiezas)
  | ({ readonly tipo: 'cambia-la-regla'; readonly restriccion: boolean } & ConPiezas)
  | { readonly tipo: 'no-se-entiende'; readonly motivo: string }
  | { readonly tipo: 'ya-esta' };

/** Lo que hay en la mesa en un momento. */
export interface EnLaMesa {
  readonly restriccion: boolean;
  readonly arbol: Nodo;
  readonly pasos: readonly Paso[];
  readonly ultimo: Paso | null;
  readonly ejecutado: boolean;
}

const VACIO: Nodo = { clase: 'constante', numero: 1, valor: 0 };

/** Todo sale del programa y de cuántos pasos se han dado, así que no hace falta guardarlo. */
export function ver({ programa, restriccion, hechos }: Estado): EnLaMesa {
  const lectura = leer(programa);
  const arbol = lectura.bien ? lectura.arbol : VACIO;
  const pasos = recorrer(arbol, restriccion);
  return {
    restriccion,
    arbol,
    pasos,
    ultimo: pasos[Math.min(hechos, pasos.length) - 1] ?? null,
    ejecutado: hechos > pasos.length,
  };
}

const choqueDe = (ultimo: Paso | null): Choque | null =>
  ultimo?.tipo === 'iguala' ? ultimo.igualdad.choque : null;

/** El tipo del programa, cuando ya se sabe. */
export const tipoDe = (estado: Estado): string | null => {
  const { ultimo } = ver(estado);
  return ultimo?.tipo === 'acaba' ? `\`${conLetras(ultimo.suyo)}\`` : null;
};

/** Cuántas letras distintas quedan libres en el tipo del programa. */
export const letrasDe = (estado: Estado): number | null => {
  const { ultimo } = ver(estado);
  return ultimo?.tipo === 'acaba' ? sueltas(ultimo.suyo, []).length : null;
};

/** Lo que ha dado al ejecutarlo, o `null` si aún no se ha hecho. */
export const resultadoDe = (estado: Estado): Resultado | null => {
  const { arbol, ejecutado } = ver(estado);
  return ejecutado ? ejecutar(arbol) : null;
};

const conLetras = (tipo: Tipo): string => escribirTipo(tipo, comoEnMl(sueltas(tipo, [])));

const contarChoque = (choque: Choque): string =>
  choque.clase === 'chocan'
    ? `\`${escribirTipo(choque.uno)}\` no puede ser \`${escribirTipo(choque.otro)}\``
    : `\`t${choque.numero}\` tendría que ser \`${escribirTipo(choque.tipo)}\`, y se contiene a sí misma`;

const contarResultado = (resultado: Resultado): string => {
  switch (resultado.clase) {
    case 'bien':
      return `Da ${resultado.escribe}`;
    case 'mal':
      return `Sale mal, porque ${resultado.motivo}`;
    case 'no-acaba':
      return 'No acaba. Se para después de muchas llamadas';
  }
};

const lista = (letras: readonly number[]): string => letras.map((numero) => `\`t${numero}\``).join(', ');

const suyoAhora = ({ tipo }: Conocido, ultimo: Paso): Tipo => entero(tipo, ultimo.sabido);

function piezaDeNombre(conocido: Conocido, ultimo: Paso, id: IdPieza): PiezaViva {
  const { nombre, libres } = conocido;
  const suyo = suyoAhora(conocido, ultimo);
  return {
    id,
    padre: 'nombres',
    nombre: `\`${nombre}\``,
    valor: `\`${escribirTipo(suyo)}\``,
    explicacion:
      libres.length === 0
        ? 'Tiene un solo tipo, el mismo en todos los sitios donde se use.'
        : `En cada uso se cambia ${lista(libres)} por letras nuevas, así que puede tener un tipo distinto cada vez.`,
    partes: [],
    relaciones: sueltas(suyo, []).map((numero) => ({
      tipo: 'necesita',
      hacia: `letras/t${numero}`,
      explicacion: 'Cuando se sepa qué es esta letra se sabrá más de su tipo.',
    })),
  };
}

function piezaDeIgualdad({ trozo, llamado, uno, otro, choque }: Igualdad, id: IdPieza): PiezaViva {
  return {
    id,
    padre: 'igualdades',
    nombre: `Por \`${trozo}\``,
    valor: `\`${escribirTipo(uno)}\` = \`${escribirTipo(otro)}\``,
    explicacion:
      choque === null
        ? `El primero es lo que se sabe de \`${llamado}\`, y el segundo, cómo se usa aquí. Tienen que ser el mismo.`
        : `No se puede cumplir. ${contarChoque(choque)}.`,
    partes: [],
    relaciones: [],
  };
}

function piezaDeLetra(numero: number, ultimo: Paso, id: IdPieza): PiezaViva | null {
  const lo = ultimo.sabido[numero - 1];
  if (lo === undefined) return null;
  const suyo = lo === null ? null : entero(lo, ultimo.sabido);
  return {
    id,
    padre: 'letras',
    nombre: `\`t${numero}\``,
    valor: suyo === null ? 'sin saber' : `\`${escribirTipo(suyo)}\``,
    explicacion:
      suyo === null
        ? 'Nadie ha dicho nada de ella todavía.'
        : 'Una igualdad la ha resuelto. Donde salga, se lee lo que pone aquí.',
    partes: [],
    relaciones: [],
  };
}

const RAICES = ['programa', 'nombres', 'igualdades', 'letras'] as const;
const SIN_NADA = { padre: null, partes: [], relaciones: [] } as const;

function cuantos(cuantas: number, una: string, varias: string, ninguna: string): string {
  if (cuantas === 0) return ninguna;
  return cuantas === 1 ? una : `${cuantas} ${varias}`;
}

function mirar({ arbol, ultimo, ejecutado, restriccion }: EnLaMesa, id: IdPieza): PiezaViva | null {
  const conocidos = ultimo?.conocidos ?? [];
  const igualdades = ultimo?.igualdades ?? [];
  const sabido = ultimo?.sabido ?? [];
  const [grupo, cual] = id.split('/');
  if (cual !== undefined) {
    if (ultimo === null) return null;
    if (grupo === 'nombres') {
      const conocido = conocidos.find(({ nodo }) => cual === String(nodo));
      return conocido === undefined ? null : piezaDeNombre(conocido, ultimo, id);
    }
    if (grupo === 'igualdades') {
      const igualdad = igualdades[Number(cual) - 1];
      return igualdad === undefined ? null : piezaDeIgualdad(igualdad, id);
    }
    return grupo === 'letras' ? piezaDeLetra(Number(cual.slice(1)), ultimo, id) : null;
  }
  switch (id) {
    case 'programa':
      return {
        ...SIN_NADA,
        id,
        nombre: 'El programa',
        valor: `\`${escribir(arbol)}\``,
        explicacion:
          'Se recorre de dentro afuera. Solo dan información las llamadas, y cada una deja una igualdad.',
        relaciones: [
          {
            tipo: 'alimenta',
            hacia: 'igualdades',
            explicacion: 'Lo que se llama tiene que aceptar lo que se le da.',
          },
        ],
      };
    case 'nombres':
      return {
        ...SIN_NADA,
        id,
        nombre: 'Los nombres',
        valor: cuantos(conocidos.length, 'uno', 'nombres', 'ninguno todavía'),
        explicacion: `Los parámetros y lo que se nombra con \`let\`. ${restriccion ? 'En un `let` solo quedan letras libres si lo que se nombra es ya un valor.' : 'En un `let` quedan libres todas las letras que no sean de fuera, aunque se nombre una llamada.'}`,
        partes: conocidos.map(({ nodo }): IdPieza => `nombres/${nodo}`),
      };
    case 'igualdades':
      return {
        ...SIN_NADA,
        id,
        nombre: 'Las igualdades',
        valor: cuantos(igualdades.length, 'una', 'igualdades', 'ninguna todavía'),
        explicacion: 'Lo que tiene que cumplirse para que cada llamada esté bien. Se resuelven según salen.',
        partes: igualdades.map((_, indice): IdPieza => `igualdades/${indice + 1}`),
        relaciones: [
          {
            tipo: 'transforma',
            hacia: 'letras',
            explicacion: 'Al resolverlas se sabe qué son algunas letras.',
          },
        ],
      };
    case 'letras':
      return {
        ...SIN_NADA,
        id,
        nombre: 'Las letras',
        valor:
          sabido.length === 0
            ? 'ninguna todavía'
            : `${sabido.filter((lo) => lo !== null).length} resueltas de ${sabido.length}`,
        explicacion: 'Una por cada tipo que no se sabía al llegar a él.',
        partes: sabido.map((_, indice): IdPieza => `letras/t${indice + 1}`),
      };
    case 'tipo': {
      if (ultimo?.tipo === 'acaba')
        return {
          ...SIN_NADA,
          id,
          nombre: 'El tipo del programa',
          valor: `\`${conLetras(ultimo.suyo)}\``,
          explicacion: 'El más general que hay. Los demás tipos correctos salen de él cambiando las letras.',
        };
      const choque = choqueDe(ultimo);
      return choque === null
        ? null
        : {
            ...SIN_NADA,
            id,
            nombre: 'El tipo del programa',
            valor: 'no tiene',
            explicacion: `${contarChoque(choque)}. No hay nada que poner en las letras para que se cumplan todas las igualdades.`,
          };
    }
    case 'ejecucion':
      return ejecutado
        ? {
            ...SIN_NADA,
            id,
            nombre: 'Al ejecutarlo',
            valor: contarResultado(ejecutar(arbol)),
            explicacion:
              'Se ejecuta sin mirar los tipos, los tenga o no, para ver si el algoritmo ha acertado al aceptarlo o al rechazarlo.',
          }
        : null;
    default:
      return null;
  }
}

const raicesDe = (vista: EnLaMesa): readonly IdPieza[] =>
  [...RAICES, 'tipo', 'ejecucion'].filter((id) => mirar(vista, id) !== null);

function cambiadas(estado: Estado, siguiente: Estado): readonly IdPieza[] {
  const antes = ver(estado);
  const ahora = ver(siguiente);
  return raicesDe(ahora)
    .flatMap((id): readonly IdPieza[] => [id, ...(mirar(ahora, id)?.partes ?? [])])
    .filter((id) => haCambiado(mirar(antes, id), mirar(ahora, id)));
}

function seguir(estado: Estado): Transicion<Estado, Suceso> {
  const { arbol, pasos } = ver(estado);
  if (estado.hechos > pasos.length) return { estado, sucesos: [{ tipo: 'ya-esta' }] };
  const siguiente = { ...estado, hechos: estado.hechos + 1 };
  const tocadas = cambiadas(estado, siguiente);
  const paso = pasos[estado.hechos];
  return {
    estado: siguiente,
    sucesos: [
      paso === undefined
        ? {
            tipo: 'ejecuta',
            resultado: ejecutar(arbol),
            conTipo: pasos.at(-1)?.tipo === 'acaba',
            piezas: tocadas,
          }
        : { tipo: 'averigua', paso, piezas: tocadas },
    ],
  };
}

function contarPaso(paso: Paso): string {
  switch (paso.tipo) {
    case 'entra':
      return `De \`${paso.nombre}\` no se sabe nada, y se le pone una letra nueva, \`t${paso.numero}\`.`;
    case 'nombra': {
      const que = `\`${paso.nombre}\` es \`${escribirTipo(paso.suyo)}\`.`;
      if (paso.libres.length > 0)
        return `${que} Nadie más va a hablar de ${lista(paso.libres)}, y se deja libre para copiarla en cada uso.`;
      const quedan = sueltas(paso.suyo, paso.sabido);
      if (quedan.length === 0) return `${que} No le queda ninguna letra.`;
      return paso.esValor
        ? `${que} ${lista(quedan)} es también de algo de fuera, así que no se puede copiar.`
        : `${que} Lo que se nombra no es un valor, porque al ejecutarlo se hace una llamada. ${lista(quedan)} no queda libre.`;
    }
    case 'copia':
      return `Aquí se usa \`${paso.nombre}\` con letras nuevas, como \`${escribirTipo(paso.suyo)}\`.`;
    case 'iguala': {
      const { igualdad, nuevas } = paso;
      const { trozo, uno, otro, choque } = igualdad;
      const dice = `Por \`${trozo}\`, \`${escribirTipo(uno)}\` tiene que ser \`${escribirTipo(otro)}\`.`;
      if (choque !== null) return `${dice} No puede ser: ${contarChoque(choque)}.`;
      return nuevas.length === 0
        ? `${dice} Ya lo era.`
        : `${dice} Sale que ${nuevas.map(({ numero, tipo }) => `\`t${numero}\` es \`${escribirTipo(tipo)}\``).join(' y que ')}.`;
    }
    case 'acaba':
      return `No quedan llamadas. El programa es \`${conLetras(paso.suyo)}\`.`;
  }
}

function describirPaso(paso: Paso): string {
  switch (paso.tipo) {
    case 'entra':
      return `Pone una letra a \`${paso.nombre}\``;
    case 'nombra':
      return `Decide qué letras de \`${paso.nombre}\` quedan libres`;
    case 'copia':
      return `Copia el tipo de \`${paso.nombre}\``;
    case 'iguala':
      return `Mira la llamada \`${paso.igualdad.trozo}\``;
    case 'acaba':
      return 'Escribe el tipo del programa';
  }
}

function contarEjecucion(resultado: Resultado, conTipo: boolean): string {
  const que = `Se ejecuta sin mirar los tipos. ${contarResultado(resultado)}.`;
  if (conTipo) return resultado.clase === 'mal' ? `${que} Se había aceptado, y no se debía.` : que;
  return resultado.clase === 'mal' ? que : `${que} Se ha rechazado un programa que iba bien.`;
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-algoritmo-w',
  iniciar: ({ programa, restriccion }) => ({ programa, restriccion, hechos: 0 }),
  reducir: (estado, accion) => {
    switch (accion.tipo) {
      case 'sigue':
        return seguir(estado);
      case 'escribe': {
        const lectura = leer(accion.programa);
        if (!lectura.bien) return { estado, sucesos: [{ tipo: 'no-se-entiende', motivo: lectura.motivo }] };
        const siguiente = { ...estado, programa: accion.programa, hechos: 0 };
        return {
          estado: siguiente,
          sucesos: [
            { tipo: 'empieza-otro', programa: escribir(lectura.arbol), piezas: cambiadas(estado, siguiente) },
          ],
        };
      }
      case 'cambia-la-restriccion': {
        const siguiente = { ...estado, restriccion: !estado.restriccion, hechos: 0 };
        return {
          estado: siguiente,
          sucesos: [
            {
              tipo: 'cambia-la-regla',
              restriccion: siguiente.restriccion,
              piezas: cambiadas(estado, siguiente),
            },
          ],
        };
      }
    }
  },
  siguiente: (estado) => (ver(estado).ejecutado ? null : { tipo: 'sigue' }),
  describir: (accion, estado) => {
    switch (accion.tipo) {
      case 'sigue': {
        const { pasos, ejecutado } = ver(estado);
        const paso = pasos[estado.hechos];
        if (ejecutado) return 'No queda nada que hacer';
        if (paso === undefined) return 'Ejecuta el programa';
        return describirPaso(paso);
      }
      case 'escribe':
        return 'Empieza con el programa que has escrito';
      case 'cambia-la-restriccion':
        return estado.restriccion ? 'Quita la restricción de valores' : 'Pone la restricción de valores';
    }
  },
  narrar: (suceso) => {
    switch (suceso.tipo) {
      case 'averigua':
        return { texto: contarPaso(suceso.paso), piezas: suceso.piezas };
      case 'ejecuta':
        return { texto: contarEjecucion(suceso.resultado, suceso.conTipo), piezas: suceso.piezas };
      case 'empieza-otro':
        return { texto: `Se empieza con \`${suceso.programa}\`.`, piezas: suceso.piezas };
      case 'cambia-la-regla':
        return {
          texto: suceso.restriccion
            ? 'En un `let` solo quedarán libres las letras de lo que ya es un valor. Se empieza otra vez.'
            : 'En un `let` quedarán libres todas las letras que no sean de fuera. Se empieza otra vez.',
          piezas: suceso.piezas,
        };
      case 'no-se-entiende':
        return { texto: `No se entiende. ${suceso.motivo}` };
      case 'ya-esta':
        return { texto: 'El programa ya se ha recorrido y se ha ejecutado.' };
    }
  },
  piezas: (estado) => raicesDe(ver(estado)),
  examinar: (estado, id) => mirar(ver(estado), id),
  invariantes: [
    {
      nombre: 'las igualdades que se han resuelto se cumplen',
      seCumple: (estado) => {
        const { ultimo } = ver(estado);
        return (ultimo?.igualdades ?? []).every(
          ({ uno, otro, choque }) =>
            choque !== null ||
            escribirTipo(entero(uno, ultimo?.sabido ?? [])) ===
              escribirTipo(entero(otro, ultimo?.sabido ?? [])),
        );
      },
    },
    {
      nombre: 'un programa con tipo no sale mal al ejecutarlo',
      seCumple: (estado) => {
        const { arbol, ultimo, ejecutado } = ver(estado);
        return !(ejecutado && ultimo?.tipo === 'acaba') || ejecutar(arbol).clase !== 'mal';
      },
      exigible: ({ restriccion }) => restriccion,
    },
  ],
};
