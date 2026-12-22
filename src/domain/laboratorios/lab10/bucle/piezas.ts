/** Lo que contesta cada cosa que se puede señalar en la mesa del bucle. */
import type { Cifra } from '../../../anatomia/anatomia.ts';
import type { PiezaViva } from '../../nucleo/motor.ts';
import { cifra, contar } from '../comun/texto.ts';
import type { Decimales } from '../comun/texto.ts';
import { lleva, MICROS } from './estado.ts';
import type { Estado, Fase, Fotograma, Paso, Politica } from './estado.ts';
import { NIVELES } from './fisica.ts';
import type { Obstaculo } from './fisica.ts';
import { CON_ARTICULO, enMilisegundos, UNA_PIZCA } from './palabras.ts';

const enNumero = (nombre: string, valor: string, matiz?: string): Cifra => ({
  nombre,
  valor,
  categoria: 'ilustracion',
  ...(matiz === undefined ? {} : { matiz }),
});
const metros = (cuantos: number, decimales: Decimales = 3): string => `${cifra(cuantos, decimales)} m`;

const HACE: Readonly<Record<Fase, string>> = {
  leer: 'va a leer el reloj',
  actualizar: 'va a dar un paso',
  dibujar: 'va a dibujar',
};

const POLITICA: Readonly<Record<Politica, string>> = {
  atado: 'Da un paso en cada fotograma, siempre del mismo tamaño, sin mirar cuánto tiempo ha pasado.',
  variable: 'Da un paso en cada fotograma, tan largo como el tiempo que ha pasado desde el anterior.',
  semifijo:
    'Reparte el tiempo que ha pasado en pasos de un tamaño máximo, y el último dura lo que sobre. El tamaño del último cambia de una máquina a otra.',
  fijo: 'Echa en el acumulador el tiempo que ha pasado y da pasos iguales mientras quepan. Lo que sobra se queda para el fotograma siguiente.',
  interpolado:
    'Da pasos iguales mientras quepan en el acumulador, y dibuja un punto entre los dos últimos según lo que haya sobrado.',
};

function maquina({ configuracion, reloj, fase }: Estado): PiezaViva {
  const { hercios, costeDelPaso, costeDeDibujar } = configuracion;
  return {
    id: 'maquina',
    padre: null,
    nombre: 'La máquina',
    valor: `${enMilisegundos(reloj / MICROS)}, ${HACE[fase]}`,
    explicacion: POLITICA[configuracion.politica],
    categoria: 'ilustracion',
    cifras: [
      enNumero('Imágenes por segundo', cifra(hercios), 'las que enseña la pantalla'),
      enNumero('Lo que tarda en dar un paso', enMilisegundos(costeDelPaso / MICROS)),
      enNumero('Lo que tarda en dibujar', enMilisegundos(costeDeDibujar / MICROS)),
    ],
    partes: [],
    relaciones: [
      { tipo: 'controla', hacia: 'partida', explicacion: 'Decide cuántos pasos da y cuánto dura cada uno.' },
      { tipo: 'alimenta', hacia: 'pantalla', explicacion: 'Le manda una imagen por fotograma.' },
    ],
  };
}

function acumulador({ configuracion, acumulador: hay }: Estado): PiezaViva {
  const { paso, tope } = configuracion;
  const guarda = lleva(configuracion, 'fijo', 'interpolado');
  return {
    id: 'acumulador',
    padre: null,
    nombre: 'El acumulador',
    valor: enMilisegundos(hay),
    explicacion: guarda
      ? 'Tiempo que ya ha pasado en el reloj y la partida todavía no ha vivido. Cada paso se lleva el suyo, y nunca se tira lo que sobra.'
      : 'Este bucle no guarda tiempo de un fotograma para otro: al acabar está siempre a cero.',
    categoria: 'ilustracion',
    cifras: [
      ...(lleva(configuracion, 'variable') ? [] : [enNumero('Lo que dura un paso', enMilisegundos(paso))]),
      ...(guarda ? [enNumero('Pasos que caben', cifra(hay / paso, 2))] : []),
      enNumero('Tope por fotograma', tope === null ? 'ninguno' : enMilisegundos(tope)),
    ],
    partes: [],
    relaciones: [{ tipo: 'alimenta', hacia: 'partida', explicacion: 'De aquí sale el tiempo de cada paso.' }],
  };
}

function partida(estado: Estado): PiezaViva {
  const { tiempo, pasos, actual } = estado;
  return {
    id: 'partida',
    padre: null,
    nombre: 'La partida',
    valor: `${contar(pasos, 'paso', 'pasos')}, ${enMilisegundos(tiempo)}`,
    explicacion:
      'Lo que calcula la física: dónde está el personaje y a qué velocidad sube o baja. Solo cambia cuando se da un paso.',
    categoria: 'ilustracion',
    cifras: [
      enNumero('x', metros(actual.x)),
      enNumero('y', metros(actual.y)),
      enNumero('Velocidad vertical', `${cifra(actual.vy, 2)} m/s`),
      enNumero('Tiene algo debajo', actual.apoyado ? 'sí' : 'no'),
    ],
    partes: [],
    relaciones:
      pasos === 0
        ? []
        : [
            {
              tipo: 'equivale',
              hacia: `paso-${pasos}`,
              explicacion: 'Está como la dejó el último paso.',
            },
          ],
  };
}

const ultimoDibujado = ({ fotogramas }: Estado): Fotograma | undefined =>
  fotogramas.findLast(({ dibujo }) => dibujo !== null);

function pantalla(estado: Estado): PiezaViva {
  const { leidoEn = 0, numero = 0, dibujo = null } = ultimoDibujado(estado) ?? {};
  const base = {
    id: 'pantalla',
    padre: null,
    nombre: 'La pantalla',
    categoria: 'ilustracion',
    partes: [],
  } as const;
  if (dibujo === null) {
    return {
      ...base,
      valor: 'Todavía negra',
      explicacion: 'No se ha dibujado ningún fotograma.',
      relaciones: [],
    };
  }
  const { x, y, alfa, instante, visibleEn } = dibujo;
  const diferencia = leidoEn / MICROS - instante;
  const retraso = Math.abs(diferencia) < UNA_PIZCA ? 0 : diferencia;
  return {
    ...base,
    valor: `Fotograma ${cifra(numero)}: x ${metros(x)}, y ${metros(y)}`,
    explicacion: `Enseña la partida en el instante ${enMilisegundos(instante)}. Cuando se leyó el reloj, marcaba ${enMilisegundos(leidoEn / MICROS)}.`,
    cifras: [
      enNumero(`Va por ${retraso < 0 ? 'delante' : 'detrás'} del reloj`, enMilisegundos(Math.abs(retraso))),
      enNumero('Peso del último paso', `${cifra(Math.round(alfa * 100))} %`, 'el resto es del anterior'),
      enNumero('Se ve a los', enMilisegundos(visibleEn / MICROS)),
    ],
    relaciones: [
      { tipo: 'copia', hacia: `fotograma-${numero}`, explicacion: 'Es lo que compuso ese fotograma.' },
    ],
  };
}

function teclado({ configuracion, teclasPulsadas, quiereSaltar }: Estado): PiezaViva {
  const faltan = configuracion.teclas.slice(teclasPulsadas);
  const [proxima] = faltan;
  return {
    id: 'teclado',
    padre: null,
    nombre: 'La tecla de saltar',
    valor: quiereSaltar ? 'Pulsada, esperando a un paso' : 'Sin pulsar',
    explicacion:
      'Una vez por fotograma, el bucle mira si se ha pulsado. Si ese fotograma no da ningún paso, la pulsación espera al siguiente.',
    categoria: 'ilustracion',
    cifras: [
      enNumero('Pulsaciones que faltan', cifra(faltan.length)),
      ...(proxima === undefined ? [] : [enNumero('La próxima', `a los ${enMilisegundos(proxima / MICROS)}`)]),
    ],
    partes: [],
    relaciones: [
      { tipo: 'controla', hacia: 'partida', explicacion: 'El próximo paso empezará con un salto.' },
    ],
  };
}

function tiempo({ fotogramas, configuracion }: Estado): PiezaViva {
  return {
    id: 'tiempo',
    padre: null,
    nombre: 'La tira del tiempo',
    valor: contar(fotogramas.length, 'fotograma', 'fotogramas'),
    explicacion: `Cada fotograma desde que lee el reloj hasta que se ve. Una pantalla de ${cifra(configuracion.hercios)} Hz cambia la imagen cada ${enMilisegundos(1 / configuracion.hercios)}.`,
    categoria: 'ilustracion',
    partes: fotogramas.map(({ numero }) => `fotograma-${numero}`),
    relaciones: [],
  };
}

function fotograma({ numero, leidoEn, lapso, recortado, pasos, dibujo }: Fotograma): PiezaViva {
  const vivido = pasos.reduce((suma, { dt }) => suma + dt, 0);
  return {
    id: `fotograma-${numero}`,
    padre: 'tiempo',
    nombre: `Fotograma ${cifra(numero)}`,
    valor: `${contar(pasos.length, 'paso', 'pasos')}${dibujo === null ? ', sin dibujar' : ''}`,
    explicacion:
      `Leyó el reloj a los ${enMilisegundos(leidoEn / MICROS)}, ${enMilisegundos(lapso + recortado)} después que el anterior. ` +
      `Sus pasos suman ${enMilisegundos(vivido)} de partida.`,
    categoria: 'ilustracion',
    cifras: [
      enNumero('Tiempo que se cree', enMilisegundos(lapso)),
      ...(recortado > 0 ? [enNumero('Tiempo que tira', enMilisegundos(recortado))] : []),
      ...(dibujo === null ? [] : [enNumero('Se ve a los', enMilisegundos(dibujo.visibleEn / MICROS))]),
    ],
    partes: pasos.map((paso) => `paso-${paso.numero}`),
    relaciones:
      numero === 1
        ? []
        : [
            {
              tipo: 'necesita',
              hacia: `fotograma-${numero - 1}`,
              explicacion: 'Cuenta el tiempo desde que ese leyó el reloj.',
            },
          ],
  };
}

function paso({ numero, dt, salta, cuerpo }: Paso, suyo: number): PiezaViva {
  return {
    id: `paso-${numero}`,
    padre: `fotograma-${suyo}`,
    nombre: `Paso ${cifra(numero)}`,
    valor: enMilisegundos(dt),
    explicacion: `Mueve la partida ${enMilisegundos(dt)}${salta ? ', y tenía una pulsación de saltar esperándolo' : ''}.`,
    categoria: 'ilustracion',
    cifras: [
      enNumero('x al acabar', metros(cuerpo.x)),
      enNumero('y al acabar', metros(cuerpo.y)),
      enNumero('Velocidad vertical', `${cifra(cuerpo.vy, 2)} m/s`),
    ],
    partes: [],
    relaciones:
      numero === 1
        ? []
        : [
            {
              tipo: 'necesita',
              hacia: `paso-${numero - 1}`,
              explicacion: 'Empieza donde lo dejó ese.',
            },
          ],
  };
}

const PARA_QUE: Readonly<Record<Obstaculo['id'], string>> = {
  cornisa: 'Un salto perfecto sube 1,6 metros. Con pasos largos se queda más bajo.',
  muro: 'Los choques se miran al acabar cada paso. Si uno es más largo que el muro, puede no verlo.',
};

function nivel({ configuracion }: Estado): PiezaViva {
  const obstaculos = NIVELES[configuracion.nivel];
  return {
    id: 'nivel',
    padre: null,
    nombre: 'El escenario',
    valor: obstaculos.length === 0 ? 'Suelo llano' : `Suelo y ${CON_ARTICULO[obstaculos[0]?.id ?? 'suelo']}`,
    explicacion:
      'El personaje corre siempre hacia la derecha a 5 metros por segundo. Solo decide cuándo salta.',
    categoria: 'ilustracion',
    partes: obstaculos.map(({ id }) => id),
    relaciones: [],
  };
}

function obstaculo(estado: Estado, cual: string): PiezaViva | null {
  const suyo = NIVELES[estado.configuracion.nivel].find(({ id }) => id === cual);
  if (suyo === undefined) return null;
  const { id, desde, hasta, alto } = suyo;
  return {
    id,
    padre: 'nivel',
    nombre: id === 'cornisa' ? 'La cornisa' : 'El muro',
    valor: `${metros(hasta - desde, 1)} de ancho y ${metros(alto, 1)} de alto`,
    explicacion: PARA_QUE[id],
    categoria: 'ilustracion',
    cifras: [enNumero('Empieza en x', metros(desde, 1)), enNumero('Acaba en x', metros(hasta, 1))],
    partes: [],
    relaciones: [],
  };
}

const FIJAS = ['maquina', 'acumulador', 'partida', 'pantalla', 'teclado', 'tiempo', 'nivel'] as const;

export const piezas = (): readonly string[] => FIJAS;

/** Un fotograma o un paso por su número, o una cosa del escenario por su nombre. */
function numerada(estado: Estado, id: string): PiezaViva | null {
  const [, clase, numero] = /^(fotograma|paso)-([1-9]\d*)$/u.exec(id) ?? [];
  if (numero === undefined) return obstaculo(estado, id);
  if (clase === 'fotograma') {
    const suyo = estado.fotogramas[Number(numero) - 1];
    return suyo === undefined ? null : fotograma(suyo);
  }
  for (const { numero: suyo, pasos } of estado.fotogramas) {
    const encontrado = pasos.find((uno) => uno.numero === Number(numero));
    if (encontrado !== undefined) return paso(encontrado, suyo);
  }
  return null;
}

export function examinar(estado: Estado, id: string): PiezaViva | null {
  switch (id) {
    case 'maquina':
      return maquina(estado);
    case 'acumulador':
      return acumulador(estado);
    case 'partida':
      return partida(estado);
    case 'pantalla':
      return pantalla(estado);
    case 'teclado':
      return teclado(estado);
    case 'tiempo':
      return tiempo(estado);
    case 'nivel':
      return nivel(estado);
    default:
      return numerada(estado, id);
  }
}
