/** La actividad del camino contrario: se encadenan capas en español y la declaración se escribe sola. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { pideParentesis, prohibicionDe, signoDe, textoDeTrozos, trozosDe } from '../comun/escritura.ts';
import type { CapaElegida, Trozo } from '../comun/escritura.ts';
import { textoDe } from '../comun/frase.ts';
import { cifrasDe } from './analizar.ts';
import { estudiar, ultimoNombre } from './estudio.ts';
import { citar, codigo, noProcede } from './modelo.ts';
import type { Escribiendo, Maquina, Pedido } from './modelo.ts';

export const textoEscrito = ({ nombre, capas, base }: Escribiendo): string =>
  textoDeTrozos(trozosDe(nombre, capas, base));

/** Lo que dice en español una cadena de capas: se escribe y se le da a leer al analizador. */
function fraseDelPedido(nombre: string, { capas, base }: Pedido): string {
  return fraseDelTexto(textoDeTrozos(trozosDe(nombre, capas, base))) ?? '';
}

/** Para escribir hacen falta definiciones: de `S` solo importa que sea una clase. */
const CABECERA = 'struct S { int n; };\n';

function estudioDelTexto(texto: string) {
  return ultimoNombre(estudiar(`${CABECERA}extern ${texto}`, 'cpp'));
}

const fraseDelTexto = (texto: string): string | null => {
  const nombre = estudioDelTexto(texto);
  return nombre === null ? null : `${textoDe(nombre.frase)}.`;
};

export const vocablo = (capa: CapaElegida): string => {
  switch (capa.clase) {
    case 'puntero':
      return capa.cv.includes('const') ? 'puntero constante a' : 'puntero a';
    case 'referencia':
      return capa.valor === 'lvalue' ? 'referencia a' : 'referencia a rvalue a';
    case 'miembro':
      return `puntero a un miembro de \`${capa.de}\``;
    case 'array':
      return `array de ${numeroEscrito(capa.limite)}`;
    case 'funcion':
      return capa.parametros.length === 0
        ? 'función que no recibe nada y devuelve'
        : `función que recibe ${capa.parametros.map((uno) => codigo(uno)).join(' y ')} y devuelve`;
  }
};

const terminada = ({ base }: Escribiendo): boolean => base !== null;

const MAXIMO_DE_CAPAS = 8;

function piezas(estado: Escribiendo): readonly IdPieza[] {
  return [
    ...(estado.pedido === null ? [] : ['pedido']),
    'codigo',
    ...(tipoEscrito(estado) === null ? [] : ['tipo']),
  ];
}

const tipoEscrito = (estado: Escribiendo) =>
  terminada(estado) ? (estudioDelTexto(textoEscrito(estado))?.declarado.lectura.tipo ?? null) : null;

/** Cada trozo del código, con un nombre que no cambia aunque se añadan capas alrededor. */
function idDeTrozo(trozos: readonly Trozo[], posicion: number): IdPieza {
  const trozo = trozos[posicion];
  if (trozo?.de === 'capa') return `codigo/capa-${(trozo.capa ?? 0) + 1}`;
  if (trozo?.de === 'parentesis')
    return `codigo/parentesis-${(trozo.capa ?? 0) + 1}-${trozo.texto === '(' ? 'abre' : 'cierra'}`;
  return `codigo/${trozo?.de ?? 'final'}`;
}

function examinar(estado: Escribiendo, id: IdPieza): PiezaViva | null {
  const { pedido, nombre } = estado;
  if (id === 'pedido') return pedido === null ? null : elPedido(estado, pedido);
  if (id.startsWith('pedido/')) return pedido === null ? null : unaCapaPedida(estado, pedido, id);
  const trozos = trozosDe(nombre, estado.capas, estado.base);
  if (id === 'codigo') {
    return {
      id,
      padre: null,
      nombre: 'La declaración que sale',
      valor: codigo(textoEscrito(estado)),
      explicacion:
        'Un puntero o una referencia se escribe a la izquierda de lo que ya hay. Un array o una función, a la derecha.',
      partes: trozos.map((_, posicion) => idDeTrozo(trozos, posicion)),
      relaciones: [],
    };
  }
  if (id === 'tipo') return elTipo(estado);
  const posicion = trozos.findIndex((_, cual) => idDeTrozo(trozos, cual) === id);
  const trozo = trozos[posicion];
  return trozo === undefined ? null : unTrozo(estado, trozo, id);
}

function elTipo(estado: Escribiendo): PiezaViva | null {
  const tipo = tipoEscrito(estado);
  if (tipo === null) return null;
  return {
    id: 'tipo',
    padre: null,
    nombre: 'Lo que entiende el analizador',
    valor: fraseDelTexto(textoEscrito(estado)) ?? '',
    explicacion:
      'La declaración recién escrita, leída otra vez desde el principio: tiene que decir lo que se pidió.',
    ...cifrasDe(tipo),
    partes: [],
    relaciones: [
      { tipo: 'equivale', hacia: 'codigo', explicacion: 'Es la misma declaración, vuelta a leer.' },
    ],
  };
}

function elPedido(estado: Escribiendo, pedido: Pedido): PiezaViva {
  return {
    id: 'pedido',
    padre: null,
    nombre: 'Lo que hay que escribir',
    valor: fraseDelPedido(estado.nombre, pedido),
    explicacion:
      'La frase se escribe en el orden en que se dice: la primera capa es la que queda pegada al nombre.',
    partes: [...pedido.capas.map((_, posicion) => `pedido/capa-${posicion + 1}`), 'pedido/base'],
    relaciones: [],
  };
}

function unaCapaPedida(estado: Escribiendo, { capas, base }: Pedido, id: IdPieza): PiezaViva | null {
  const esBase = id === 'pedido/base';
  const numero = Number(/^pedido\/capa-([1-9]\d*)$/u.exec(id)?.[1]);
  const capa = capas[numero - 1];
  if (!esBase && capa === undefined) return null;
  const puesta = estado.capas[numero - 1];
  const hecha = capa === undefined ? estado.base === base : puesta !== undefined && mismaCapa(capa, puesta);
  const destino = esBase ? 'codigo/base' : `codigo/capa-${numero}`;
  return {
    id,
    padre: 'pedido',
    nombre: esBase ? 'Tipo base pedido' : `Capa pedida ${numero}`,
    valor: capa === undefined ? codigo(base) : vocablo(capa),
    explicacion: hecha ? 'Ya está escrita.' : 'Falta por escribir.',
    partes: [],
    relaciones: hecha
      ? [{ tipo: 'transforma', hacia: destino, explicacion: 'Estos son los signos que la escriben.' }]
      : [],
  };
}

function unTrozo({ capas, nombre }: Escribiendo, trozo: Trozo, id: IdPieza): PiezaViva {
  const numero = (trozo.capa ?? 0) + 1;
  const capa = capas[trozo.capa ?? -1];
  const valor = codigo(trozo.texto);
  const base = { id, padre: 'codigo', valor, partes: [], relaciones: [] };
  switch (trozo.de) {
    case 'nombre':
      return {
        ...base,
        nombre: `El nombre, ${codigo(nombre)}`,
        explicacion: 'Todo se escribe alrededor de él.',
      };
    case 'base':
      return { ...base, nombre: 'Tipo base', explicacion: 'Se escribe el primero y se lee el último.' };
    case 'final':
      return { ...base, nombre: 'Punto y coma', explicacion: 'Termina la declaración.' };
    case 'capa':
      return {
        ...base,
        nombre: `Capa ${numero}`,
        explicacion: capa === undefined ? 'Una capa.' : `Dice «${vocablo(capa)}».`,
        relaciones:
          numero > 1
            ? [
                {
                  tipo: 'necesita',
                  hacia: `codigo/capa-${numero - 1}`,
                  explicacion: 'Se escribe alrededor de lo que ya había.',
                },
              ]
            : [],
      };
    case 'parentesis':
      return {
        ...base,
        nombre: `Paréntesis de la capa ${numero} (${trozo.texto === '(' ? 'abre' : 'cierra'})`,
        explicacion: `Sin él, ${codigo(signoDe(capas[trozo.capa ?? 0] ?? { clase: 'array', limite: 1 }))} se pegaría al nombre antes que ${codigo(signoDe(capas[numero - 2] ?? { clase: 'puntero', cv: [] }))}, y la declaración diría otra cosa.`,
        relaciones: [
          {
            tipo: 'protege',
            hacia: `codigo/capa-${numero - 1}`,
            explicacion: 'La deja más cerca del nombre que lo que viene detrás.',
          },
        ],
      };
  }
}

const mismaCapa = (una: CapaElegida, otra: CapaElegida | undefined): boolean =>
  otra !== undefined && signoDe(una) === signoDe(otra);

/** Por qué la mesa no puede escribir la capa siguiente por el lector. */
function porQueNoSigue(estado: Escribiendo): string {
  if (terminada(estado)) return 'La declaración ya está completa.';
  return estado.pedido === null
    ? 'No hay ninguna frase que seguir: di tú qué capa va después.'
    : 'Lo que hay escrito ya no es lo que pide la frase. Vuelve atrás y prueba con otra capa.';
}

function siguiente(estado: Escribiendo) {
  const { pedido, capas } = estado;
  if (pedido === null || terminada(estado)) return null;
  // Si el lector se ha salido de lo pedido, la mesa no sabe seguir por él.
  if (!capas.every((capa, posicion) => mismaCapa(capa, pedido.capas[posicion]))) return null;
  const capa = pedido.capas[capas.length];
  return capa === undefined
    ? ({ tipo: 'poner-base', base: pedido.base } as const)
    : ({ tipo: 'anadir', capa } as const);
}

function anadir(estado: Escribiendo, capa: CapaElegida) {
  if (terminada(estado))
    return noProcede(
      'El tipo base ya está puesto, y es lo último que se dice: la declaración está completa.',
    );
  const { capas } = estado;
  if (capas.length >= MAXIMO_DE_CAPAS)
    return noProcede(`Con ${MAXIMO_DE_CAPAS} capas ya no hay quien la lea. Pon el tipo base.`);
  const nuevas = [...capas, capa];
  const prohibida = prohibicionDe(nuevas);
  if (prohibida !== null)
    return noProcede(`Eso no existe. ${prohibida.mensaje} Lo dice ${citar(prohibida.regla)}.`);
  const nuevo = { ...estado, capas: nuevas };
  const anterior = capas.at(-1);
  const signo = codigo(signoDe(capa));
  const donde = capa.clase === 'array' || capa.clase === 'funcion' ? 'a la derecha' : 'a la izquierda';
  const porque =
    anterior !== undefined && pideParentesis(anterior, capa)
      ? ` Antes hay que encerrar lo que ya estaba entre paréntesis: sin ellos, ${signo} se pegaría al nombre antes que ${codigo(signoDe(anterior))}.`
      : '';
  const numero = nuevas.length;
  return {
    procede: true,
    estado: nuevo,
    texto: `Se dice «${vocablo(capa)}» y se escribe ${signo}, ${donde} de lo que hay.${porque} Queda ${codigo(textoEscrito(nuevo))}.`,
    tocadas: [
      'codigo',
      `codigo/capa-${numero}`,
      `codigo/parentesis-${numero}-abre`,
      `codigo/parentesis-${numero}-cierra`,
      `pedido/capa-${numero}`,
    ],
  } as const;
}

function ponerBase(estado: Escribiendo, base: string) {
  if (terminada(estado)) return noProcede('El tipo base ya está puesto.');
  if (estudiar(`${CABECERA}extern ${base} *x;`, 'cpp').errores.length > 0) {
    return noProcede(`${codigo(base)} no es un tipo que esta mesa conozca.`);
  }
  const nuevo = { ...estado, base };
  const entendido = estudioDelTexto(textoEscrito(nuevo));
  const { errores } = estudiar(`${CABECERA}extern ${textoEscrito(nuevo)}`, 'cpp');
  const [error] = errores;
  const tipo = entendido?.declarado.lectura.tipo ?? null;
  if (error !== undefined || tipo === null) {
    return noProcede(
      `${codigo(base)} no puede ir aquí. ${error?.mensaje ?? 'No es un tipo que se conozca.'}`,
    );
  }
  return {
    procede: true,
    estado: nuevo,
    texto: `El tipo base, ${codigo(base)}, se escribe delante de todo. La declaración está completa: ${codigo(textoEscrito(nuevo))}.`,
    tocadas: ['codigo', 'codigo/base', 'pedido/base', 'tipo'],
  } as const;
}

export const escribiendo: Maquina<Escribiendo> = {
  aplicar: (estado, accion) => {
    switch (accion.tipo) {
      case 'anadir':
        return anadir(estado, accion.capa);
      case 'poner-base':
        return ponerBase(estado, accion.base);
      case 'elegir':
        return noProcede('Aquí no hay nada escrito que elegir: di qué capa va después.');
      case 'seguir': {
        const suya = siguiente(estado);
        if (suya === null) {
          return noProcede(porQueNoSigue(estado));
        }
        return suya.tipo === 'anadir' ? anadir(estado, suya.capa) : ponerBase(estado, suya.base);
      }
      case 'terminar': {
        let actual = estado;
        for (let suya = siguiente(actual); suya !== null; suya = siguiente(actual)) {
          const hecha = suya.tipo === 'anadir' ? anadir(actual, suya.capa) : ponerBase(actual, suya.base);
          if (!hecha.procede) return hecha;
          actual = hecha.estado;
        }
        if (actual === estado) return noProcede(porQueNoSigue(estado));
        return {
          procede: true,
          estado: actual,
          texto: `Escrita entera: ${codigo(textoEscrito(actual))}.`,
          tocadas: [
            'codigo',
            'pedido',
            'tipo',
            ...(examinar(actual, 'codigo')?.partes ?? []),
            ...(examinar(actual, 'pedido')?.partes ?? []),
          ],
        };
      }
    }
  },
  siguiente,
  describir: (accion) => {
    switch (accion.tipo) {
      case 'anadir':
        return `Añadir «${vocablo(accion.capa)}»`;
      case 'poner-base':
        return `Poner el tipo base, ${codigo(accion.base || 'ninguno')}`;
      case 'terminar':
        return 'Escribir todo lo que falta';
      case 'seguir':
        return 'Escribir lo que va después';
      case 'elegir':
        return 'Elegir una pieza';
    }
  },
  piezas,
  examinar,
};
