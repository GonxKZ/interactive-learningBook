/** Lo que cuenta la carga: qué está previsto y qué acaba de pasar. */
import type { Narracion } from '../../../nucleo/motor.ts';
import type { AccionDeCarga, Clase, Destino, EstadoDeCarga, Salud, SucesoDeCarga } from './tipos.ts';

export const NOMBRE_DE_DESTINO: Readonly<Record<Destino, string>> = {
  pagos: 'El servicio de pagos',
  catalogo: 'El catálogo',
};
export const EN_DESTINO: Readonly<Record<Destino, { readonly al: string; readonly en: string }>> = {
  pagos: { al: 'al servicio de pagos', en: 'en el servicio de pagos' },
  catalogo: { al: 'al catálogo', en: 'en el catálogo' },
};
/** Para los nombres y los valores, donde «el servicio de pagos» es demasiado largo. */
export const CORTO: Readonly<Record<Destino, { readonly a: string; readonly de: string }>> = {
  pagos: { a: 'a pagos', de: 'de pagos' },
  catalogo: { a: 'al catálogo', de: 'del catálogo' },
};

/** Con coma decimal y las cifras agrupadas de tres en tres a partir de cinco. */
export function enCifras(numero: number): string {
  const [entera = '0', decimal = '0'] = numero.toFixed(1).split('.');
  const agrupada = entera.length > 4 ? entera.replaceAll(/\B(?=(?:\d{3})+$)/gu, '\u202f') : entera;
  return decimal === '0' ? agrupada : `${agrupada},${decimal}`;
}

/** Microsegundos del modelo, escritos en milisegundos. */
export const enMilisegundos = (micros: number): string => `${enCifras(micros / 1000)} ms`;

const SALUDES: Readonly<Record<Salud, string>> = {
  bien: 'vuelve a funcionar bien',
  lento: 'empieza a ir lento',
  apagado: 'se apaga',
};
const YA_ESTABA: Readonly<Record<Salud, string>> = {
  bien: 'ya funcionaba bien',
  lento: 'ya iba lento',
  apagado: 'ya estaba apagado',
};

const laPeticion = (clase: Clase, numero: number): string => `la ${clase} ${numero}`;
const LaPeticion = (clase: Clase, numero: number): string => `La ${clase} ${numero}`;

const claseDe = ({ peticiones }: EstadoDeCarga, numero: number): Clase =>
  peticiones.find((una) => una.numero === numero)?.clase ?? 'compra';

function describirCita(estado: EstadoDeCarga): string {
  const [cita] = estado.agenda;
  if (cita === undefined) return 'No queda nada previsto';
  switch (cita.tipo) {
    case 'llega':
      return `Llega ${laPeticion(cita.clase, estado.numeradas + 1)}`;
    case 'acaba': {
      const clase = cita.destino === 'pagos' ? 'compra' : 'consulta';
      const vez = cita.intento > 1 ? `, intento ${cita.intento}` : '';
      return `${NOMBRE_DE_DESTINO[cita.destino]} acaba ${laPeticion(clase, cita.numero)}${vez}`;
    }
    case 'vence':
      return `Se acaba el plazo de ${laPeticion(claseDe(estado, cita.numero), cita.numero)}`;
    case 'reintenta':
      return `${LaPeticion(claseDe(estado, cita.numero), cita.numero)} vuelve a llamar`;
    case 'averia':
      return `${NOMBRE_DE_DESTINO[cita.destino]} ${SALUDES[cita.salud]}`;
  }
}

export function describirCarga(accion: AccionDeCarga, estado: EstadoDeCarga): string {
  switch (accion.tipo) {
    case 'sigue':
      return describirCita(estado);
    case 'adelanta':
      return Number.isFinite(accion.ms) && accion.ms > 0
        ? `Pasan ${enCifras(accion.ms)} ms`
        : 'No pasa el tiempo';
    case 'cambia':
      return `${NOMBRE_DE_DESTINO[accion.destino]} ${SALUDES[accion.salud]}`;
  }
}

const encargo = (numero: number, intento: number): string => `encargo-${numero}-${intento}`;
const peticion = (numero: number): string => `peticion-${numero}`;

function contarLlamada(suceso: Extract<SucesoDeCarga, { tipo: 'llama' }>): Narracion {
  const { numero, clase, destino, intento, encuentra, delante } = suceso;
  const { al } = EN_DESTINO[destino];
  const quien =
    intento === 1
      ? 'La tienda llama'
      : `La tienda llama por ${intento}.ª vez para ${laPeticion(clase, numero)}`;
  const piezas = [peticion(numero), encargo(numero, intento)];
  switch (encuentra) {
    case 'puesto':
      return { texto: `${quien} ${al}.`, piezas };
    case 'cola': {
      const lugar = delante === 0 ? 'la primera' : `con ${delante} delante`;
      return { texto: `${quien} ${al} y la petición se pone a la cola, ${lugar}.`, piezas };
    }
    case 'cola-llena':
      return { texto: `${quien} ${al}, que tiene la cola llena.`, piezas: [destino] };
    case 'nadie':
      return {
        texto: `${quien} ${al}. Está apagado, pero la tienda no lo sabe: se queda esperando.`,
        piezas: [peticion(numero)],
      };
  }
}

function contarFallo(suceso: Extract<SucesoDeCarga, { tipo: 'falla-el-intento' }>): Narracion {
  const { numero, clase, destino, intento, motivo, sigueAlli } = suceso;
  switch (motivo) {
    case 'plazo': {
      const plazo = `Se acaba el plazo de ${laPeticion(clase, numero)}`;
      return sigueAlli
        ? {
            texto: `${plazo}. La tienda deja de esperar, pero el encargo sigue ${EN_DESTINO[destino].en}, que no se entera.`,
            piezas: [peticion(numero), encargo(numero, intento)],
          }
        : { texto: `${plazo} y nadie ha contestado.`, piezas: [peticion(numero)] };
    }
    case 'cola-llena':
      return { texto: 'En vez de hacerla esperar, le dice que no en el acto.' };
    case 'plomos':
      return {
        texto: `El cortacircuitos no deja salir la llamada de ${laPeticion(clase, numero)}: falla en el acto, sin molestar ${EN_DESTINO[destino].al}.`,
        piezas: ['plomos'],
      };
  }
}

function contarCambio(suceso: Extract<SucesoDeCarga, { tipo: 'cambia' }>): Narracion {
  const { destino, salud, perdidos } = suceso;
  const cambio = `${NOMBRE_DE_DESTINO[destino]} ${SALUDES[salud]}`;
  if (perdidos === 0) return { texto: `${cambio}.`, piezas: [destino] };
  const loSuyo = perdidos === 1 ? 'el encargo que tenía' : `los ${perdidos} encargos que tenía`;
  return { texto: `${cambio} y pierde ${loSuyo} entre manos.`, piezas: [destino] };
}

export function narrarCarga(suceso: SucesoDeCarga): Narracion {
  switch (suceso.tipo) {
    case 'llega':
      return {
        texto: `Llega ${laPeticion(suceso.clase, suceso.numero)}.`,
        piezas: [`cuentas/${suceso.clase}`],
      };
    case 'sin-hilo': {
      const { numero, delante } = suceso;
      const lugar = delante === 0 ? '' : ` detrás de otras ${delante}`;
      return {
        texto: `No hay ningún hilo libre para atenderla: espera${delante === 1 ? ' detrás de otra' : lugar}.`,
        piezas: [peticion(numero)],
      };
    }
    case 'llama':
      return contarLlamada(suceso);
    case 'empieza': {
      const { numero, clase, destino, intento, puesto } = suceso;
      return {
        texto: `El puesto ${puesto} ${CORTO[destino].de} se pone con ${laPeticion(clase, numero)}.`,
        piezas: [encargo(numero, intento), `${destino}/puesto-${puesto}`],
      };
    }
    case 'servida': {
      const { numero, clase, intento, tardo } = suceso;
      return {
        texto: `${LaPeticion(clase, numero)} tiene respuesta ${enMilisegundos(tardo)} después de llegar.`,
        piezas: [peticion(numero), encargo(numero, intento), `cuentas/${clase}`],
      };
    }
    case 'para-nadie': {
      const { numero, clase, destino, intento, gastado, vaPor } = suceso;
      const que =
        vaPor === null
          ? `${laPeticion(clase, numero)} y ya no la espera nadie`
          : `el intento ${intento} de ${laPeticion(clase, numero)}, que ya no espera nadie, porque la tienda va por el ${vaPor}`;
      return {
        texto: `${NOMBRE_DE_DESTINO[destino]} acaba ${que}: ${enMilisegundos(gastado)} de trabajo tirados.`,
        piezas: [encargo(numero, intento)],
      };
    }
    case 'salta': {
      const { numero, clase, destino, intento, vaPor } = suceso;
      return {
        texto:
          vaPor === null
            ? `${NOMBRE_DE_DESTINO[destino]} se salta ${laPeticion(clase, numero)}: mira el plazo y ve que ya no la espera nadie.`
            : `${NOMBRE_DE_DESTINO[destino]} se salta el intento ${intento} de ${laPeticion(clase, numero)}: mira el plazo y ve que ya ha vencido. La tienda va por el ${vaPor}.`,
        piezas: [encargo(numero, intento), destino],
      };
    }
    case 'falla-el-intento':
      return contarFallo(suceso);
    case 'volvera': {
      const { numero, intento, espera } = suceso;
      return {
        texto:
          espera === 0
            ? `Lo intentará otra vez ahora mismo: será el intento ${intento}.`
            : `Lo intentará otra vez dentro de ${enMilisegundos(espera)}: será el intento ${intento}.`,
        piezas: [peticion(numero)],
      };
    }
    case 'se-rinde': {
      const { numero, clase, tardo } = suceso;
      const cuentas = `cuentas/${clase}`;
      return tardo === 0
        ? {
            texto: `${LaPeticion(clase, numero)} se queda sin respuesta, pero lo sabe al instante.`,
            piezas: [cuentas],
          }
        : {
            texto: `${LaPeticion(clase, numero)} se queda sin respuesta, ${enMilisegundos(tardo)} después de llegar.`,
            piezas: [cuentas, peticion(numero)],
          };
    }
    case 'saltan-los-plomos': {
      const { fallos, descanso } = suceso;
      return {
        texto: `Van ${fallos} fallos seguidos y salta el cortacircuitos: no saldrá ninguna llamada a pagos hasta que pasen ${enMilisegundos(descanso)} sin otro fallo.`,
        piezas: ['plomos'],
      };
    }
    case 'descansa-de-nuevo': {
      const { numero, clase, descanso } = suceso;
      return {
        texto: `La llamada de ${laPeticion(clase, numero)} había salido antes de que saltara el cortacircuitos, y también falla: el descanso de ${enMilisegundos(descanso)} vuelve a empezar.`,
        piezas: ['plomos'],
      };
    }
    case 'prueba-suerte':
      return {
        texto: `Ha pasado el descanso. El cortacircuitos deja pasar una sola llamada, ${laPeticion(suceso.clase, suceso.numero)}, para ver si pagos funciona.`,
        piezas: ['plomos'],
      };
    case 'vuelve-la-luz':
      return {
        texto: suceso.eraLaPrueba
          ? 'La llamada de prueba ha salido bien: el cortacircuitos vuelve a dejar pasar todas.'
          : 'Esa llamada había salido antes de que saltara el cortacircuitos. Lo toma por buena señal, sin esperar a la prueba, y vuelve a dejar pasar todas.',
        piezas: ['plomos'],
      };
    case 'cambia':
      return contarCambio(suceso);
    case 'ya-estaba':
      return { texto: `${NOMBRE_DE_DESTINO[suceso.destino]} ${YA_ESTABA[suceso.salud]}.` };
    case 'pasa-el-tiempo': {
      const { desde, hasta, servidas, fallidas } = suceso;
      return {
        texto: `De los ${enMilisegundos(desde)} a los ${enMilisegundos(hasta)}: ${servidas} con respuesta y ${fallidas} sin ella.`,
      };
    }
    case 'no-procede':
      return { texto: suceso.porque };
  }
}
