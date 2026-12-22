/** Las piezas del sistema buddy: el terreno con sus bloques y las listas de huecos de cada tamaño. */
import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import type { PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { kibDe, paginasDe, pareja } from './buddy.ts';
import type { Bloque } from './buddy.ts';
import type { Estado } from './instrumento.ts';
import { ORDEN_MAXIMO, empiezaEn, idDeBloque } from './palabras.ts';

const BITS = Math.log2(kibDe(ORDEN_MAXIMO));

const sitio = (inicio: number): string =>
  `${empiezaEn(inicio)} KiB, ${empiezaEn(inicio).toString(2).padStart(BITS, '0')} en binario`;

const cuantos = (numero: number): string =>
  numero === 0 ? 'ninguno' : `${numero} bloque${numero === 1 ? '' : 's'}`;

/** Lo que mantiene separado a un bloque libre: su pareja o el que ocupe un trozo de ella. */
function loQueEspera(bloque: Bloque, { bloques, tarea }: Estado): RelacionViva | null {
  if (bloque.orden === ORDEN_MAXIMO) return null;
  const desde = pareja(bloque.inicio, bloque.orden);
  const hasta = desde + paginasDe(bloque.orden);
  const dentro = bloques.filter(({ inicio }) => inicio >= desde && inicio < hasta);
  const suya = dentro.find(({ orden }) => orden === bloque.orden);
  if (suya) {
    const grande = `un bloque de ${kibDe(bloque.orden + 1)} KiB`;
    let cuando = `Cuando quede libre se juntarán en ${grande}.`;
    if (suya.dueno === null)
      cuando =
        tarea?.tipo === 'repartir'
          ? `Acaban de separarse, y volverán a ser ${grande} cuando las dos estén libres.`
          : `También está libre, y en el próximo paso serán ${grande}.`;
    return { tipo: 'espera', hacia: idDeBloque(suya), explicacion: `Es su pareja. ${cuando}` };
  }
  const estorbo = dentro.find(({ dueno }) => dueno !== null) ?? dentro[0];
  if (!estorbo) return null;
  return {
    tipo: 'espera',
    hacia: idDeBloque(estorbo),
    explicacion:
      'Su pareja está partida y este bloque ocupa un trozo. No se juntarán hasta que esté entera y libre.',
  };
}

function valorDe({ inicio, dueno }: Bloque, { tarea }: Estado): string {
  if (dueno) return `\`${dueno.letra}\`, que pidió ${dueno.kib} KiB`;
  if (tarea?.inicio !== inicio) return 'libre';
  return tarea.tipo === 'juntar' ? 'libre, a punto de juntarse' : `elegido para \`${tarea.dueno.letra}\``;
}

function examinarBloque(bloque: Bloque, estado: Estado): PiezaViva {
  const { inicio, orden, dueno } = bloque;
  const mide = kibDe(orden);
  const espera = dueno === null ? loQueEspera(bloque, estado) : null;
  const cifras: Cifra[] = [{ nombre: 'Empieza en', valor: sitio(inicio), categoria: 'ilustracion' }];
  if (orden < ORDEN_MAXIMO)
    cifras.push({ nombre: 'Su pareja', valor: sitio(pareja(inicio, orden)), categoria: 'ilustracion' });
  if (dueno && dueno.kib < mide)
    cifras.push({ nombre: 'Se pierde dentro', valor: `${mide - dueno.kib} KiB`, categoria: 'ilustracion' });
  return {
    id: idDeBloque(bloque),
    padre: 'terreno',
    nombre: `KiB ${empiezaEn(inicio)} a ${empiezaEn(inicio) + mide}`,
    valor: valorDe(bloque, estado),
    explicacion:
      orden === ORDEN_MAXIMO
        ? `Un bloque de ${mide} KiB. Es el terreno entero, así que no tiene pareja.`
        : `Un bloque de ${mide} KiB. Su pareja empieza en el KiB ${empiezaEn(pareja(inicio, orden))}, y entre los dos sitios solo cambia el bit que vale ${mide}.`,
    cifras,
    partes: [],
    relaciones: espera ? [espera] : [],
  };
}

function examinarLista(orden: number, { bloques }: Estado): PiezaViva {
  const libres = bloques.filter((bloque) => bloque.dueno === null && bloque.orden === orden);
  return {
    id: `orden-${orden}`,
    padre: 'listas',
    nombre: `Huecos de ${kibDe(orden)} KiB`,
    valor: cuantos(libres.length),
    explicacion: `La lista de los bloques libres de orden ${orden}, que miden ${paginasDe(orden)} ${orden === 0 ? 'página' : 'páginas'}. Para servir una petición de ese tamaño se mira primero aquí.`,
    partes: [],
    relaciones: libres.map((bloque) => ({
      tipo: 'apunta',
      hacia: idDeBloque(bloque),
      explicacion: 'Está en la lista porque nadie lo usa.',
    })),
  };
}

function examinarTerreno({ bloques }: Estado): PiezaViva {
  const libres = bloques.filter(({ dueno }) => dueno === null);
  const suma = libres.reduce((total, { orden }) => total + kibDe(orden), 0);
  const perdido = bloques.reduce(
    (total, { orden, dueno }) => total + (dueno === null ? 0 : kibDe(orden) - dueno.kib),
    0,
  );
  return {
    id: 'terreno',
    padre: null,
    nombre: 'El terreno',
    valor: `${suma} KiB libres de ${kibDe(ORDEN_MAXIMO)}`,
    explicacion: 'Los 64 KiB que se reparten, en 16 páginas de 4 KiB, con los bloques que hay ahora.',
    cifras: [{ nombre: 'Se pierde por redondeo', valor: `${perdido} KiB`, categoria: 'ilustracion' }],
    partes: bloques.map(idDeBloque),
    relaciones: [],
  };
}

export function examinar(estado: Estado, id: string): PiezaViva | null {
  if (id === 'terreno') return examinarTerreno(estado);
  if (id === 'listas')
    return {
      id,
      padre: null,
      nombre: 'Las listas de huecos',
      valor: cuantos(estado.bloques.filter(({ dueno }) => dueno === null).length),
      explicacion: 'Una lista por cada tamaño. Linux enseña lo que mide cada una en `/proc/buddyinfo`.',
      partes: Array.from({ length: ORDEN_MAXIMO + 1 }, (_, orden) => `orden-${orden}`),
      relaciones: [{ tipo: 'describe', hacia: 'terreno', explicacion: 'Dicen qué bloques están libres.' }],
    };
  if (id === 'sin-servir')
    return {
      id,
      padre: null,
      nombre: 'Peticiones sin servir',
      valor: String(estado.sinServir),
      explicacion:
        'Las que no encontraron un bloque libre bastante grande, aunque sumando huecos hubiera sitio.',
      partes: [],
      relaciones: [],
    };
  const bloque = estado.bloques.find((uno) => idDeBloque(uno) === id);
  if (bloque) return examinarBloque(bloque, estado);
  const orden = Number(/^orden-([0-4])$/u.exec(id)?.[1]);
  return Number.isNaN(orden) ? null : examinarLista(orden, estado);
}
