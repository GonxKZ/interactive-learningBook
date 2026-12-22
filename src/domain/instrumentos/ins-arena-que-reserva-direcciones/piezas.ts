/** Las piezas de la arena: la reserva con sus tramos y sus páginas, las tres medidas, los objetos y la marca. */
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Estado, Objeto } from './instrumento.ts';
import { PAGINA, PAGINAS_POR_TRAMO, RESERVA, TRAMO, TRAMOS, bytes, cifra } from './medidas.ts';

const enKib = (cuantos: number): string => `${cifra(cuantos / 1024)} KiB`;

const hojas = (desde: number): readonly number[] =>
  Array.from({ length: PAGINAS_POR_TRAMO }, (_, lugar) => desde + lugar);

function examinarTramo(numero: number, { comprometido, conMarco }: Estado): PiezaViva {
  const abierto = numero * TRAMO < comprometido;
  const suyas = hojas(numero * PAGINAS_POR_TRAMO);
  const usadas = suyas.filter((pagina) => conMarco.includes(pagina)).length;
  return {
    id: `tramo-${numero}`,
    padre: 'reserva',
    nombre: `Tramo ${numero}`,
    valor: abierto ? `con permiso, ${usadas} de ${PAGINAS_POR_TRAMO} páginas con marco` : 'sin permiso',
    explicacion: abierto
      ? 'Sus 64 KiB se pueden leer y escribir. Cada página tendrá marco cuando se toque.'
      : 'Son 64 KiB de direcciones apartadas. Tocarlas ahora mataría el programa.',
    cifras: [{ nombre: 'Empieza en', valor: `byte ${cifra(numero * TRAMO)}`, categoria: 'ilustracion' }],
    partes: abierto ? suyas.map((pagina) => `pagina-${pagina}`) : [],
    relaciones: [],
  };
}

function examinarPagina(numero: number, { conMarco }: Estado): PiezaViva {
  const tiene = conMarco.includes(numero);
  return {
    id: `pagina-${numero}`,
    padre: `tramo-${Math.floor(numero / PAGINAS_POR_TRAMO)}`,
    nombre: `Página ${numero}`,
    valor: tiene ? 'con marco' : 'sin marco',
    explicacion: tiene
      ? 'Tiene detrás 4 KiB de memoria física desde la primera vez que se escribió en ella.'
      : 'Se puede usar, pero no gasta memoria física hasta que alguien la toque.',
    cifras: [{ nombre: 'Empieza en', valor: `byte ${cifra(numero * PAGINA)}`, categoria: 'ilustracion' }],
    partes: [],
    relaciones: [],
  };
}

function examinarObjeto({ letra, inicio, mide, pedido, escrito }: Objeto): PiezaViva {
  const primera = Math.floor(inicio / PAGINA);
  return {
    id: `objeto-${letra}`,
    padre: 'objetos',
    nombre: `Objeto ${letra}`,
    valor: `${bytes(pedido)}, ${escrito ? 'escrito' : 'sin escribir'}`,
    explicacion: `Va del byte ${cifra(inicio)} al ${cifra(inicio + mide - 1)}. La arena no guarda esta ficha en ningún sitio, solo la guardas tú al apuntar su dirección.`,
    cifras: [{ nombre: 'Se pierde al redondear', valor: bytes(mide - pedido), categoria: 'ilustracion' }],
    partes: [],
    relaciones: [
      {
        tipo: 'necesita',
        hacia: `pagina-${primera}`,
        explicacion: 'Empieza en esta página, y sin marco no hay dónde escribirlo.',
      },
    ],
  };
}

/** Las piezas de primer nivel, una por cada nombre. */
const PRIMERAS: Readonly<Record<string, (estado: Estado) => Omit<PiezaViva, 'id' | 'padre'>>> = {
  reserva: () => ({
    nombre: 'Las direcciones reservadas',
    valor: enKib(RESERVA),
    explicacion: 'Un tramo de direcciones que no usará nadie más. Reservarlo no gasta memoria física.',
    partes: Array.from({ length: TRAMOS }, (_, numero) => `tramo-${numero}`),
    relaciones: [],
  }),
  avance: ({ avance }) => ({
    nombre: 'El avance',
    valor: `byte ${cifra(avance)}`,
    explicacion: 'El primer byte sin repartir. Pedir lo adelanta y vaciar lo devuelve al principio.',
    partes: [],
    relaciones:
      avance < RESERVA
        ? [
            {
              tipo: 'apunta',
              hacia: `tramo-${Math.floor(avance / TRAMO)}`,
              explicacion: 'Aquí irá el próximo objeto.',
            },
          ]
        : [],
  }),
  comprometido: ({ comprometido }) => ({
    nombre: 'Lo comprometido',
    valor: enKib(comprometido),
    explicacion:
      'Las direcciones que ya se pueden leer y escribir. Crece de 64 en 64 KiB y aquí no baja nunca.',
    partes: [],
    relaciones: [{ tipo: 'describe', hacia: 'reserva', explicacion: 'Dice cuántos tramos tienen permiso.' }],
  }),
  residente: ({ conMarco }) => ({
    nombre: 'La memoria residente',
    ingles: 'resident set size',
    valor: enKib(conMarco.length * PAGINA),
    explicacion:
      'La memoria física que gasta la arena, contada en páginas con marco. Solo sube cuando se escribe.',
    partes: [],
    relaciones: [{ tipo: 'describe', hacia: 'reserva', explicacion: 'Dice cuántas páginas tienen marco.' }],
  }),
  objetos: ({ objetos }) => ({
    nombre: 'Los objetos',
    valor: objetos.length === 1 ? 'uno' : objetos.length === 0 ? 'ninguno' : String(objetos.length),
    explicacion: 'Lo que se ha pedido y todavía cuenta, en el orden en que se pidió.',
    partes: objetos.map(({ letra }) => `objeto-${letra}`),
    relaciones: [],
  }),
  marca: ({ marca }) => ({
    nombre: 'La marca',
    valor: marca === null ? 'sin apuntar' : `byte ${cifra(marca)}`,
    explicacion: 'Un avance antiguo que el programa se ha guardado para poder volver a él.',
    partes: [],
    relaciones:
      marca === null || marca === RESERVA
        ? []
        : [
            {
              tipo: 'apunta',
              hacia: `tramo-${Math.floor(marca / TRAMO)}`,
              explicacion: 'Volver lleva el avance hasta aquí.',
            },
          ],
  }),
};

export function examinar(estado: Estado, id: string): PiezaViva | null {
  const primera = Object.hasOwn(PRIMERAS, id) ? PRIMERAS[id] : undefined;
  if (primera) return { ...primera(estado), id, padre: null };
  const [, clase, nombre = ''] = /^(tramo|pagina|objeto)-([a-z0-9]+)$/u.exec(id) ?? [];
  if (clase === 'objeto') {
    const objeto = estado.objetos.find(({ letra }) => letra === nombre);
    return objeto ? examinarObjeto(objeto) : null;
  }
  const numero = Number(nombre);
  if (clase === undefined || String(numero) !== nombre) return null;
  if (clase === 'tramo') return numero < TRAMOS ? examinarTramo(numero, estado) : null;
  return numero * PAGINA < estado.comprometido ? examinarPagina(numero, estado) : null;
}
