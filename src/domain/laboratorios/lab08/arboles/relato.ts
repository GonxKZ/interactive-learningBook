/** Cómo se cuentan las operaciones de los árboles y cada uno de sus pasos. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { rango } from '../comun/numeros.ts';
import type { Relato } from '../comun/taller.ts';
import { cuantas, enumerar, hex, loPedido } from '../comun/texto.ts';
import type { Hecho, Paso, Resultado } from './hechos.ts';
import { CLAVES_COMO_MUCHO, CLAVE_MAXIMA, NADA, NEGRO } from './modelo.ts';
import type { Color, Lado, Operacion } from './modelo.ts';
import type { Motivo } from './planes.ts';

export const piezaDeNodo = (nodo: number): IdPieza => `nodos/${nodo.toString(16)}`;
export const piezaDeClave = (clave: number): IdPieza => `clave-${clave}`;
const casilla = (orden: number): IdPieza => `casillas/${orden}`;

const la = (clave: number): string => `la ${numeroEscrito(clave)}`;
const La = (clave: number): string => `La ${numeroEscrito(clave)}`;
const color = (uno: Color): string => (uno === NEGRO ? 'negra' : 'roja');
const lista = (claves: readonly number[]): string => enumerar(claves.map(la));

type De<Tipo extends Hecho['tipo']> = Hecho & { readonly tipo: Tipo };

function nombrar({ tipo, clave }: Operacion): string {
  return tipo === 'recorrer' ? 'recorrer todas las claves en orden' : `${tipo} la clave ${loPedido(clave)}`;
}

function rotular({ hecho }: Paso): string {
  switch (hecho.tipo) {
    case 'baja':
      return `Compara con ${la(hecho.en.clave)}`;
    case 'confirma':
      return hecho.candidato === null ? 'Ve que no hay ninguna que sirva' : 'Comprueba si es la que busca';
    case 'cuelga':
      return hecho.padre === null
        ? 'Pide un nodo y lo pone de raíz'
        : `Pide un nodo y lo cuelga de ${la(hecho.padre.clave)}`;
    case 'padre-negro':
      return `Mira el color de ${la(hecho.padre.clave)}`;
    case 'repinta':
      return `Cambia de color a ${la(hecho.abuelo.clave)} y a sus dos hijas`;
    case 'gira':
      return `Gira: baja ${la(hecho.baja.clave)} y sube ${la(hecho.sube.clave)}`;
    case 'raiz-negra':
      return 'Pinta la raíz de negro';
    case 'busca-sucesor':
      return `Busca la que va después de ${la(hecho.sale.clave)}`;
    case 'descuelga':
      return `Saca el nodo de ${la(hecho.sale.clave)}`;
    case 'sube-la-falta':
      return `Pinta de rojo a la hermana, ${la(hecho.hermano.clave)}`;
    case 'tapa-la-falta':
      return `Pinta de negro ${la(hecho.en.clave)}`;
    case 'primer-nodo':
      return 'Baja por la izquierda hasta la menor';
    case 'mira-nodo':
      return `Mira las claves del nodo de ${hex(hecho.nodo)}`;
    case 'parte':
      return `Parte en dos el nodo de ${hex(hecho.nodo)}`;
    case 'raiz-nueva':
      return 'Pone una raíz nueva encima';
    case 'mete':
      return `Guarda ${la(hecho.clave)} en el nodo de ${hex(hecho.nodo)}`;
    case 'saca':
      return `Quita ${la(hecho.clave)} del nodo de ${hex(hecho.nodo)}`;
    case 'cambia-por':
      return `Pone ${la(hecho.otra)} en el sitio de ${la(hecho.clave)}`;
    case 'presta':
      return `Pide una clave al nodo de ${hex(hecho.de)}`;
    case 'funde':
      return `Junta el nodo de ${hex(hecho.nodo)} con el de ${hex(hecho.con)}`;
    case 'raiz-vacia':
      return 'Quita la raíz, que se ha quedado sin claves';
    case 'mira-medio':
      return `Mira la casilla ${hecho.orden}`;
    case 'crece':
      return `Pide un array de ${hecho.capacidad} casillas`;
    case 'corre':
      return hecho.hacia === 'atras'
        ? `Hace sitio y guarda ${la(hecho.clave)} en la casilla ${hecho.orden}`
        : `Cierra el hueco de ${la(hecho.clave)}`;
    case 'recorre':
      return hecho.claves.length === 1 ? 'Pasa a la siguiente' : 'Pasa a las siguientes';
    case 'fin-del-recorrido':
      return 'Ve que no hay más';
  }
}

function contarBajada({ clave, en, lado, hijo }: De<'baja'>): Narracion {
  const compara =
    en.clave === clave
      ? `Aquí está ${la(clave)}. La búsqueda solo pregunta si es menor, así que se la apunta y sigue`
      : `${La(en.clave)} es ${en.clave < clave ? 'menor' : 'mayor'} que ${la(clave)}: sigue`;
  return {
    texto: `${compara} por la ${lado}${hijo === NADA ? ', donde ya no hay nadie' : `, hasta ${hex(hijo)}`}.`,
    piezas: [piezaDeNodo(en.nodo)],
  };
}

function contarConfirmacion({ clave, candidato, n }: De<'confirma'>): Narracion {
  if (candidato === null)
    return {
      texto: n === 0 ? 'No hay ninguna clave.' : `Todas son menores que ${la(clave)}: no está.`,
    };
  const { en, lugar, clave: suya } = candidato;
  return {
    texto: `De las que no son menores que ${la(clave)}, la primera es ${suya === clave ? 'ella misma' : `${la(suya)}: no está`}.`,
    piezas: [en === 'nodo' ? piezaDeNodo(lugar) : casilla(lugar)],
  };
}

const HIJA: Readonly<Record<Lado, string>> = { izquierda: 'hija izquierda', derecha: 'hija derecha' };

function contarGiro(hecho: De<'gira'>): Narracion {
  const { baja, sube, lado, colorBaja, colorSube, cambiaDeMadre, sobrina, para } = hecho;
  const despues = {
    acaba: 'Con esto el árbol vuelve a cumplir las reglas.',
    'poner-en-fila': 'Las dos rojas ya están en fila, y falta girar otra vez.',
    'hermano-negro': 'La hermana que queda ahora es negra, y con ella se puede seguir.',
    'sobrino-fuera': 'La sobrina roja ya está por fuera, y falta girar otra vez.',
  }[para];
  const frases = [
    `${La(sube.clave)} sube al sitio de ${la(baja.clave)}, que pasa a ser su ${HIJA[lado]}.`,
    ...(cambiaDeMadre === null
      ? []
      : [`${La(cambiaDeMadre.clave)}, que va entre las dos, se cuelga ahora de ${la(baja.clave)}.`]),
    colorSube === colorBaja
      ? `Las dos quedan ${color(colorSube)}s.`
      : `${La(sube.clave)} queda ${color(colorSube)} y ${la(baja.clave)}, ${color(colorBaja)}.`,
    ...(sobrina === null
      ? []
      : [
          `${La(baja.clave)} pone el negro que faltaba. Al otro lado se pierde el de ${la(sube.clave)}, y para reponerlo se pinta de negro la sobrina, ${la(sobrina.clave)}.`,
        ]),
    despues,
  ];
  return {
    texto: frases.join(' '),
    piezas: [sube, baja, cambiaDeMadre, sobrina].flatMap((uno) =>
      uno === null ? [] : [piezaDeNodo(uno.nodo)],
    ),
  };
}

function contarSalida({ sale, sustituto, conSucesor, seQueda, faltaUno, vacio }: De<'descuelga'>): Narracion {
  if (vacio)
    return {
      texto: `${La(sale.clave)} era la última clave. El asignador recupera el nodo y el árbol se queda vacío.`,
      piezas: ['arbol'],
    };
  const deDonde = conSucesor && sustituto !== null ? sustituto : sale;
  const quien =
    sustituto === null
      ? `${La(sale.clave)} no tenía hijas, y su sitio queda vacío.`
      : conSucesor
        ? `${La(sustituto.clave)} toma el sitio, las hijas y el color de ${la(sale.clave)}. Lo que cambia son los punteros: ninguna clave se ha mudado de nodo.${seQueda === null ? '' : ` Su hija, ${la(seQueda.clave)}, se queda donde estaba ella.`}`
        : `Su única hija, ${la(sustituto.clave)}, ocupa el sitio de ${la(sale.clave)}.`;
  const falta = faltaUno
    ? `Donde estaba ${la(deDonde.clave)} hay ahora un negro menos.`
    : 'El color que se pierde es rojo, así que no falta ningún negro.';
  return {
    texto: `${quien} El asignador recupera el nodo. ${falta}`,
    piezas: [
      ...[sustituto, seQueda].flatMap((uno) => (uno === null ? [] : [piezaDeNodo(uno.nodo)])),
      'arbol',
    ],
  };
}

function contarNodo({ clave, nodo, miradas, hoja, esta, hijo }: De<'mira-nodo'>): Narracion {
  const ultima = miradas.at(-1);
  const todasMenores = ultima === undefined || ultima < clave;
  const mira = `En el nodo de ${hex(nodo)} mira ${lista(miradas)}.`;
  const ve = esta
    ? 'Ahí está.'
    : hoja
      ? `${todasMenores ? 'No hay ninguna mayor' : `${La(ultima)} ya es mayor`} y es una hoja: ${la(clave)} no está.`
      : `${todasMenores ? `${miradas.length === 1 ? 'Es menor' : 'Todas son menores'}: sigue por el último hijo` : `${La(ultima)} ya es mayor: sigue por el hijo que tiene delante`}, en ${hex(hijo)}.`;
  return { texto: `${mira} ${ve}`, piezas: [piezaDeNodo(nodo)] };
}

function contarDelB(
  hecho: De<'parte' | 'raiz-nueva' | 'mete' | 'saca' | 'cambia-por' | 'presta' | 'funde' | 'raiz-vacia'>,
): Narracion {
  switch (hecho.tipo) {
    case 'parte': {
      const { nodo, nuevo, padre, sube, pasan } = hecho;
      return {
        texto: `El nodo de ${hex(nodo)} está lleno. Otro nuevo, en ${hex(nuevo)}, se queda con ${lista(pasan)}. La de en medio, ${la(sube)}, sube al padre para separarlos.`,
        piezas: [nodo, nuevo, padre].map(piezaDeNodo),
      };
    }
    case 'raiz-nueva':
      return {
        texto:
          'El nodo lleno es la raíz y no tiene padre al que subir una clave. Le pone uno encima, vacío. El árbol crece por arriba, y todas las hojas bajan un piso a la vez.',
        piezas: [piezaDeNodo(hecho.nodo), 'arbol'],
      };
    case 'mete': {
      const { clave, nodo, corren, primera } = hecho;
      const donde = primera
        ? `Es la primera: pide un nodo, el de ${hex(nodo)}, y guarda ahí ${la(clave)}.`
        : `Guarda ${la(clave)} en el nodo de ${hex(nodo)}.`;
      const hueco =
        corren === 0
          ? ''
          : ` ${corren === 1 ? 'La que iba detrás corre' : `Las ${corren} que iban detrás corren`} una casilla.`;
      return { texto: `${donde}${hueco}`, piezas: [piezaDeNodo(nodo), piezaDeClave(clave)] };
    }
    case 'saca': {
      const { clave, nodo, quedan, corto } = hecho;
      const van =
        quedan === 0
          ? 'Se queda sin ninguna'
          : `Le ${quedan === 1 ? 'queda' : 'quedan'} ${quedan}${corto ? ', menos de las que debe tener' : ''}`;
      return {
        texto: `Quita ${la(clave)} del nodo de ${hex(nodo)}. ${van}.`,
        piezas: [piezaDeNodo(nodo)],
      };
    }
    case 'cambia-por': {
      const { clave, nodo, otra, hoja } = hecho;
      return {
        texto: `${La(clave)} separa dos hijos y no puede faltar sin más. Pone en su sitio la anterior, ${la(otra)}, que está en la hoja de ${hex(hoja)}. Ahora hay que quitarla de allí.`,
        piezas: [piezaDeNodo(nodo), piezaDeNodo(hoja)],
      };
    }
    case 'presta': {
      const { de, a, padre, baja, sube, conHijo } = hecho;
      return {
        texto:
          `Al nodo de ${hex(de)} le sobran claves. No puede pasarle una directamente, porque quedaría fuera de orden: ` +
          `${la(sube)} sube al padre y ${la(baja)}, que estaba allí, baja al nodo de ${hex(a)}${conHijo ? ', con el hijo que le toca' : ''}.`,
        piezas: [de, a, padre].map(piezaDeNodo),
      };
    }
    case 'funde': {
      const { nodo, con, padre, baja } = hecho;
      return {
        texto: `A ningún hermano le sobran. Junta en ${hex(nodo)} las claves de los dos nodos y ${la(baja)}, que los separaba en el padre. El de ${hex(con)} queda libre.`,
        piezas: [nodo, padre].map(piezaDeNodo),
      };
    }
    case 'raiz-vacia':
      return {
        texto:
          hecho.nueva === NADA
            ? 'Era la última clave. El árbol se queda sin nodos.'
            : `La raíz no separa nada: su único hijo, el de ${hex(hecho.nueva)}, ocupa su lugar. El árbol pierde un piso por arriba.`,
        piezas: ['arbol'],
      };
  }
}

function contarDelOrdenado(hecho: De<'mira-medio' | 'crece' | 'corre'>): Narracion {
  switch (hecho.tipo) {
    case 'mira-medio': {
      const { clave, orden, suya, desde, hasta } = hecho;
      const quedan = hasta - desde;
      const van =
        quedan === 0
          ? 'No queda ninguna por descartar.'
          : `${quedan === 1 ? 'Queda' : 'Quedan'} ${cuantas(quedan, 'casilla', 'casillas')} por descartar.`;
      return {
        texto: `En la casilla ${orden} está ${la(suya)}, que ${suya < clave ? 'es menor' : 'no es menor'} que ${la(clave)}. ${van}`,
        piezas: [casilla(orden)],
      };
    }
    case 'crece': {
      const { viejo, nuevo, capacidad, n } = hecho;
      return {
        texto:
          viejo === NADA
            ? `Pide un array de ${capacidad} casillas, en ${hex(nuevo)}.`
            : `Las ${n} casillas están llenas. Pide otro array del doble, en ${hex(nuevo)}, copia allí todas las claves y devuelve el viejo.`,
        piezas: ['array'],
      };
    }
    case 'corre': {
      const { clave, orden, cuantas: van, hacia } = hecho;
      if (hacia === 'atras')
        return {
          texto:
            van === 0
              ? `Guarda ${la(clave)} en la casilla ${orden}, la primera libre.`
              : `Corre ${cuantas(van, 'clave', 'claves')} una casilla, de la última a la primera, y guarda ${la(clave)} en la ${orden}.`,
          piezas: [casilla(orden)],
        };
      return {
        texto:
          van === 0
            ? `${La(clave)} era la última. Basta con contar una menos.`
            : `Corre ${cuantas(van, 'clave', 'claves')} una casilla hacia el hueco que deja ${la(clave)}.`,
        piezas: van === 0 ? ['array'] : rango(orden, orden + 1).map(casilla),
      };
    }
  }
}

function contar({ hecho }: Paso): Narracion {
  switch (hecho.tipo) {
    case 'baja':
      return contarBajada(hecho);
    case 'confirma':
      return contarConfirmacion(hecho);
    case 'cuelga': {
      const { nuevo, padre, lado } = hecho;
      const { nodo, clave } = nuevo;
      return padre === null
        ? {
            texto: `El asignador le da los 40 bytes de ${hex(nodo)}. ${La(clave)} es la primera, y su nodo es la raíz.`,
            piezas: [piezaDeNodo(nodo), piezaDeClave(clave)],
          }
        : {
            texto: `El asignador le da los 40 bytes de ${hex(nodo)}. ${La(clave)} cuelga a la ${lado} de ${la(padre.clave)}. Entra roja para no añadir un negro solo a su camino.`,
            piezas: [piezaDeNodo(nodo), piezaDeClave(clave), piezaDeNodo(padre.nodo)],
          };
    }
    case 'padre-negro':
      return {
        texto: `${La(hecho.padre.clave)} es negra, así que no hay dos rojas seguidas. El árbol cumple las reglas.`,
        piezas: [hecho.hijo, hecho.padre].map(({ nodo }) => piezaDeNodo(nodo)),
      };
    case 'repinta': {
      const { hijo, padre, tio, abuelo } = hecho;
      return {
        texto:
          `${La(hijo.clave)} y ${la(padre.clave)} son rojas y están seguidas. Como la hermana de ${la(padre.clave)}, ${la(tio.clave)}, también es roja, las dos pasan a negro y ${la(abuelo.clave)}, a rojo. ` +
          `Cada camino tiene los mismos negros que antes. Falta mirar qué hay encima de ${la(abuelo.clave)}.`,
        piezas: [hijo, padre, tio, abuelo].map(({ nodo }) => piezaDeNodo(nodo)),
      };
    }
    case 'gira':
      return contarGiro(hecho);
    case 'raiz-negra':
      return {
        texto: hecho.sola
          ? `${La(hecho.raiz.clave)} es la raíz y se pinta de negro, que es el color que tiene siempre. Con un solo nodo no hay nada más que arreglar.`
          : `${La(hecho.raiz.clave)} es la raíz y vuelve a negro. Todos los caminos pasan por ella: ganan un negro a la vez y siguen iguales.`,
        piezas: [piezaDeNodo(hecho.raiz.nodo)],
      };
    case 'busca-sucesor':
      return {
        texto: `${La(hecho.sale.clave)} tiene dos hijas. Su sitio será para la siguiente en orden: la de más a la izquierda de las que tiene a la derecha, ${la(hecho.sucesor.clave)}.`,
        piezas: [hecho.sale, hecho.sucesor].map(({ nodo }) => piezaDeNodo(nodo)),
      };
    case 'descuelga':
      return contarSalida(hecho);
    case 'sube-la-falta': {
      const { hermano, padre } = hecho;
      return {
        texto: `La hermana, ${la(hermano.clave)}, es negra y no tiene hijas rojas. Se pinta de rojo, y ahora a los dos lados de ${la(padre.clave)} les falta lo mismo. El problema pasa a ${la(padre.clave)}.`,
        piezas: [hermano, padre].map(({ nodo }) => piezaDeNodo(nodo)),
      };
    }
    case 'tapa-la-falta': {
      const { en, porque } = hecho;
      return {
        texto:
          porque === 'era-rojo'
            ? `${La(en.clave)} era roja. Se pinta de negro, y ese es el negro que faltaba.`
            : `La falta ha llegado a la raíz, ${la(en.clave)}. Todos los caminos han perdido un negro, así que vuelven a tener los mismos.`,
        piezas: [piezaDeNodo(en.nodo)],
      };
    }
    case 'primer-nodo':
      return {
        texto: `La menor es la que está más a la izquierda: ${la(hecho.en.clave)}, en ${hex(hecho.en.nodo)}.`,
        piezas: [piezaDeNodo(hecho.en.nodo)],
      };
    case 'mira-nodo':
      return contarNodo(hecho);
    case 'parte':
    case 'raiz-nueva':
    case 'mete':
    case 'saca':
    case 'cambia-por':
    case 'presta':
    case 'funde':
    case 'raiz-vacia':
      return contarDelB(hecho);
    case 'mira-medio':
    case 'crece':
    case 'corre':
      return contarDelOrdenado(hecho);
    case 'recorre': {
      const { lugar, claves, viene } = hecho;
      const donde = {
        baja: `Baja al nodo de ${hex(lugar)} y lee`,
        sube: `Sube al nodo de ${hex(lugar)} y lee`,
        seguido: 'Lee',
      }[viene];
      return {
        texto: `${donde} ${lista(claves)}.`,
        piezas: viene === 'seguido' ? rango(lugar, lugar + claves.length).map(casilla) : [piezaDeNodo(lugar)],
      };
    }
    case 'fin-del-recorrido':
      return {
        texto:
          hecho.cuantas === 0
            ? 'No hay ninguna clave.'
            : `No queda ninguna. Han salido ${cuantas(hecho.cuantas, 'clave', 'claves')}, de menor a mayor.`,
      };
  }
}

function resolver({ clave }: Operacion, resultado: Resultado): string {
  if (resultado.tipo === 'recorrido')
    return `Ha pasado por ${cuantas(resultado.claves.length, 'clave', 'claves')}.`;
  const texto: Readonly<Record<Exclude<Resultado['tipo'], 'recorrido'>, string>> = {
    puesta: 'ya está dentro',
    'ya-estaba': 'ya estaba, y no se ha escrito nada',
    esta: 'está',
    'no-esta': 'no está',
    quitada: 'ya no está',
    'no-estaba': 'no estaba',
  };
  return `La clave ${numeroEscrito(clave)} ${texto[resultado.tipo]}.`;
}

export function explicarMotivo(motivo: Motivo): string {
  switch (motivo) {
    case 'clave-rara':
      return `Las claves son números enteros de 0 a ${numeroEscrito(CLAVE_MAXIMA)}.`;
    case 'no-cabe-mas':
      return `Esta mesa no pasa de ${cuantas(CLAVES_COMO_MUCHO, 'clave', 'claves')}.`;
  }
}

export const relato: Relato<Operacion, Paso, Resultado> = { nombrar, rotular, contar, resolver };
