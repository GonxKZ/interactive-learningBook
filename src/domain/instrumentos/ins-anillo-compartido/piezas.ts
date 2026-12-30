/** Lo que el lector puede señalar: los ocho huecos, los dos contadores, su resta y lo que ha hecho cada lado. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { cuantasHay, estaEntera, huecoDe, HUECOS, peticion } from './motor.ts';
import type { Escritura, Estado } from './motor.ts';
import { contenido } from './relato.ts';

const idDe = (hueco: number): IdPieza => `hueco/${String(hueco)}`;

export const piezas = (): readonly IdPieza[] => [
  ...Array.from({ length: HUECOS }, (_, hueco) => idDe(hueco)),
  'cola',
  'cabeza',
  'dentro',
  'programa',
  'nucleo',
];

type Suya = Omit<PiezaViva, 'padre' | 'partes' | 'relaciones'>;

const contador = (id: 'cola' | 'cabeza', valor: number): Suya => ({
  id,
  nombre: id === 'cola' ? 'La cola' : 'La cabeza',
  valor: numeroEscrito(valor),
  explicacion: `${
    id === 'cola'
      ? 'La mueve quien mete, y dice por cuál va.'
      : 'La mueve quien recoge, y dice hasta dónde ha leído.'
  } Con los últimos tres bits sale el hueco, el ${String(huecoDe(valor))}.`,
});

const NOMBRES: Readonly<Record<Escritura, string>> = {
  operacion: 'la operación',
  descriptor: 'el descriptor',
  cola: 'la cola',
};

function programa({ faltan, numero }: Estado): Suya {
  const { operacion, descriptor } = peticion(numero);
  return {
    id: 'programa',
    nombre: 'Lo que mete el programa',
    valor: `${operacion}, ${String(descriptor)}`,
    explicacion:
      faltan.length === 3
        ? 'Es la petición siguiente. Son tres escrituras, y todavía no se ve ninguna.'
        : `De esta petición falta por verse ${faltan.map((una) => NOMBRES[una]).join(' y ')}.`,
  };
}

function nucleo({ recogidas }: Estado): Suya {
  const mal = recogidas.filter((una) => !estaEntera(una)).length;
  const ultima = recogidas.at(-1);
  return {
    id: 'nucleo',
    nombre: 'Lo que ha recogido el núcleo',
    valor: ultima === undefined ? 'nada todavía' : contenido(ultima),
    explicacion:
      ultima === undefined
        ? 'Recoge cuando la cabeza y la cola son distintas.'
        : `Lleva ${String(recogidas.length)}. ${mal === 0 ? 'Todas eran lo que se pidió.' : `${String(mal)} no ${mal === 1 ? 'era' : 'eran'} lo que se pidió.`}`,
  };
}

function hueco(estado: Estado, cual: number): Suya | null {
  const suyo = estado.huecos[cual];
  if (suyo === undefined) return null;
  const { cabeza, numero, faltan } = estado;
  const desdeLaCabeza = (cual - huecoDe(cabeza) + HUECOS) % HUECOS;
  const dentro = desdeLaCabeza < cuantasHay(estado);
  const aMedias = faltan.length < 3 && cual === huecoDe(numero);
  return {
    id: idDe(cual),
    nombre: `El hueco ${String(cual)}`,
    valor: contenido(suyo),
    explicacion: aMedias
      ? 'El programa está escribiendo aquí.'
      : dentro
        ? 'Está dentro del anillo, esperando a que lo recojan.'
        : suyo.operacion === null
          ? 'No ha escrito nadie todavía.'
          : 'Está libre. Dentro queda lo que hubo la última vez.',
  };
}

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const suya = ((): Suya | null => {
    switch (id) {
      case 'cola':
        return contador('cola', estado.cola);
      case 'cabeza':
        return contador('cabeza', estado.cabeza);
      case 'dentro':
        return {
          id: 'dentro',
          nombre: 'Las que hay dentro',
          valor: String(cuantasHay(estado)),
          explicacion: `Es la cola menos la cabeza. Con un ${String(HUECOS)} está lleno.`,
        };
      case 'programa':
        return programa(estado);
      case 'nucleo':
        return nucleo(estado);
      default: {
        const [, cual] = /^hueco\/([0-7])$/u.exec(id) ?? [];
        return cual === undefined ? null : hueco(estado, Number(cual));
      }
    }
  })();
  if (suya === null) return null;
  const haciaSuHueco =
    id === 'cola' || id === 'cabeza'
      ? [
          {
            tipo: 'apunta',
            hacia: idDe(huecoDe(estado[id])),
            explicacion: 'Con la máscara sale su hueco.',
          } as const,
        ]
      : [];
  return { ...suya, padre: null, partes: [], relaciones: haciaSuHueco };
}
