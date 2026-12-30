/** Lo que se dice de cada acción y de cada suceso de la mesa del bucle. */
import type { Narracion } from '../../nucleo/motor.ts';
import { cifra, contar } from '../comun/texto.ts';
import { MICROS } from './estado.ts';
import type { Accion, Estado, Suceso } from './estado.ts';
import type { Contacto, Obstaculo } from './fisica.ts';

/** Segundos escritos en milisegundos, con un decimal si hace falta. Lo que no llega a verse, se dice. */
export function enMilisegundos(segundos: number): string {
  const decimas = Math.round(Math.abs(segundos) * 10_000);
  if (decimas === 0) return segundos === 0 ? '0 ms' : 'menos de 0,1 ms';
  return `${segundos < 0 ? '−' : ''}${cifra(decimas / 10, decimas % 10 === 0 ? 0 : 1)} ms`;
}

export const CON_ARTICULO: Readonly<Record<Obstaculo['id'] | 'suelo', string>> = {
  cornisa: 'la cornisa',
  muro: 'el muro',
  suelo: 'el suelo',
};

const enCentimetros = (metros: number): string => cifra(Math.round(metros * 100));

/** Lo siguiente que hace el bucle, según por dónde vaya. */
function loQueSigue({ fase, fotogramas, pasos }: Estado): string {
  switch (fase) {
    case 'leer':
      return `Leer el reloj y empezar el fotograma ${cifra(fotogramas.length + 1)}`;
    case 'actualizar':
      return `Dar el paso ${cifra(pasos + 1)}`;
    case 'dibujar':
      return `Dibujar el fotograma ${cifra(fotogramas.length)}`;
  }
}

export function describir(accion: Accion, estado: Estado): string {
  switch (accion.tipo) {
    case 'seguir':
      return loQueSigue(estado);
    case 'pulsar':
      return 'Pulsar la tecla de saltar';
    case 'tiron':
      return `Entretener a la máquina ${enMilisegundos(accion.dura / MICROS)}`;
  }
}

/** Un microsegundo. El redondeo se lleva muchísimo menos; lo que falte de más no es culpa suya. */
export const UNA_PIZCA = 1e-6;

/**
 * Cuántos pasos caben. Restando décimas y centésimas en binario se pierde a veces una pizca, y entonces
 * hay «20 ms» que no llegan para dos pasos de 10. No es un fallo del dibujo: al bucle de verdad le pasa.
 */
function loQueCabe(caben: number, acumulador: number, paso: number): string {
  const cuantos =
    caben === 0
      ? 'no llega para un paso'
      : `${caben === 1 ? 'cabe' : 'caben'} ${contar(caben, 'paso', 'pasos')}`;
  const porPoco = paso - (acumulador - caben * paso) < UNA_PIZCA;
  return porPoco ? ` menos una pizca que se ha llevado el redondeo, y ${cuantos}` : `: ${cuantos}`;
}

/** Qué hace cada bucle con el tiempo que acaba de leer. */
function queHaceConElTiempo({
  politica,
  lapso,
  acumulador,
  caben,
  paso,
}: Extract<Suceso, { tipo: 'leido' }>): string {
  const han = `desde el anterior han pasado ${enMilisegundos(lapso)}`;
  switch (politica) {
    case 'atado':
      return `${han}, pero este bucle no mira el reloj: va a dar un paso, como siempre`;
    case 'variable':
      return `${han}, y eso va a durar el paso`;
    case 'semifijo':
      return `${han}, que se reparten en ${contar(caben, 'trozo', 'trozos')}`;
    case 'fijo':
    case 'interpolado':
      return `${han}. Con lo que quedaba, en el acumulador hay ${enMilisegundos(acumulador)}${loQueCabe(caben, acumulador, paso)}`;
  }
}

function narrarContacto(contacto: Contacto): string {
  switch (contacto.tipo) {
    case 'aterriza':
      return contacto.en === 'suelo' ? 'Toca el suelo.' : `Cae de pie en ${CON_ARTICULO[contacto.en]}.`;
    case 'choca':
      return `Se da con el lado de ${CON_ARTICULO[contacto.con]} y no puede avanzar.`.replace(
        'de el ',
        'del ',
      );
    case 'atraviesa': {
      const { que, recorrido } = contacto;
      return (
        `Ha atravesado ${CON_ARTICULO[que.id]}. En este paso avanza ${enCentimetros(recorrido)} cm y ${CON_ARTICULO[que.id]} mide ${enCentimetros(que.hasta - que.desde)}: ` +
        'antes del paso estaba delante y después, detrás, y nadie ha mirado lo que había en medio.'
      );
    }
  }
}

function queSeDibuja({ politica, alfa, pasos, total }: Extract<Suceso, { tipo: 'dibujado' }>): string {
  if (total === 0) return 'Se dibuja la salida';
  if (politica === 'interpolado') {
    return `Se dibuja un punto al ${cifra(Math.round(alfa * 100))} % del camino entre el paso ${cifra(total - 1)} y el ${cifra(total)}`;
  }
  return pasos === 0
    ? `Se dibuja otra vez el paso ${cifra(total)}, porque este fotograma no ha dado ninguno`
    : `Se dibuja el paso ${cifra(total)}`;
}

export function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'leido': {
      const primero =
        suceso.numero === 1
          ? 'el reloj empieza a contar y todavía no ha pasado nada de tiempo'
          : queHaceConElTiempo(suceso);
      const tirado =
        suceso.recortado > 0
          ? ` Eran ${enMilisegundos(suceso.lapso + suceso.recortado)}, más que el tope, y ${enMilisegundos(suceso.recortado)} se tiran: la partida no los va a vivir.`
          : '';
      return { texto: `Fotograma ${cifra(suceso.numero)}: ${primero}.${tirado}`, piezas: ['tiempo'] };
    }
    case 'tecla':
      return {
        texto: 'El bucle ve que se ha pulsado la tecla de saltar. La usará el próximo paso.',
        piezas: ['teclado'],
      };
    case 'paso': {
      const { politica, numero, dt, acumulador, salta, enElAire } = suceso;
      const queda =
        politica === 'fijo' || politica === 'interpolado' || politica === 'semifijo'
          ? ` En el acumulador quedan ${enMilisegundos(acumulador)}.`
          : '';
      const salto = enElAire
        ? ' Se había pulsado saltar, pero está en el aire y no hace nada.'
        : ' Empieza un salto.';
      return {
        texto: `Paso ${cifra(numero)}, de ${enMilisegundos(dt)}.${salta ? salto : ''}${queda}`,
        piezas: ['partida'],
      };
    }
    case 'contacto':
      return { texto: narrarContacto(suceso.contacto), piezas: ['partida'] };
    case 'dibujado':
      return {
        texto: `${queSeDibuja(suceso)}. Se ve en la pantalla ${enMilisegundos(suceso.tarda / MICROS)} después de leer el reloj.`,
        piezas: ['pantalla'],
      };
    case 'tiron':
      return { texto: `La máquina se entretiene ${enMilisegundos(suceso.dura / MICROS)} con otra cosa.` };
    case 'tiron-pedido':
      return {
        texto: `La próxima vez que dibuje, la máquina tardará ${enMilisegundos(suceso.dura / MICROS)} de más.`,
      };
    case 'pulsada':
      return suceso.yaEstaba
        ? { texto: 'Ya había una pulsación esperando al próximo paso. Dos valen lo mismo que una.' }
        : { texto: 'La tecla de saltar está pulsada. La usará el próximo paso.', piezas: ['teclado'] };
  }
}
