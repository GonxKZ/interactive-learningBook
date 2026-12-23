/** Lo que la mesa cuenta con palabras: qué va a hacer cada acción y qué ha pasado en cada suceso. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { hex, tamano } from '../comun/direcciones.ts';
import { enumerar, unaOVarias } from '../comun/numeros.ts';
import type { Acceso, Clase } from './arquitecturas.ts';
import { arquitecturaDe, estaEsperando, ordenPendiente } from './consultas.ts';
import type {
  AccionDeTraduccion,
  EstadoDeTraduccion,
  LineaLeida,
  MotivoDeNoProceder,
  Orden,
  Recordado,
  SucesoDeTraduccion,
  Tarea,
} from './tipos.ts';

const sinPrefijo = (valor: bigint | number): string => valor.toString(16);
export const idDeNucleo = (nucleo: number): string => `nucleo-${nucleo}`;
export const idDeAcceso = (nucleo: number): string => `${idDeNucleo(nucleo)}/tarea`;
export const idDeRegistro = (nucleo: number): string => `${idDeNucleo(nucleo)}/registro`;
export const idDeTlb = (nucleo: number, cual: 1 | 2): string => `${idDeNucleo(nucleo)}/tlb-${cual}`;
export const idDeNiveles = (nucleo: number): string => `${idDeNucleo(nucleo)}/niveles`;
export const idDeAvisos = (nucleo: number): string => `${idDeNucleo(nucleo)}/avisos`;
export const idDeTabla = (marco: number): string => `tabla-${sinPrefijo(marco)}`;
export const idDeLinea = ({ marco, linea }: Pick<LineaLeida, 'marco' | 'linea'>): string =>
  `${idDeTabla(marco)}/linea-${linea}`;
export const idDeMarco = (marco: number | bigint): string => `ram/marco-${sinPrefijo(marco)}`;

/** «la PML4» o «la tabla de nivel 2». */
export const laTabla = (nombre: string): string =>
  nombre.startsWith('Nivel') ? `la tabla de ${nombre.toLowerCase()}` : `la ${nombre}`;
export const deLaTabla = (nombre: string): string => `de ${laTabla(nombre)}`;
const unaTabla = (nombre: string): string =>
  nombre.startsWith('Nivel') ? `una de ${nombre.toLowerCase()}` : `una ${nombre}`;

const mayuscula = (texto: string): string => texto.charAt(0).toUpperCase() + texto.slice(1);
const minuscula = (texto: string): string => texto.charAt(0).toLowerCase() + texto.slice(1);

export const nombreDeTlb = (cual: 1 | 2): string => (cual === 1 ? 'la TLB pequeña' : 'la TLB grande');

const LO_QUE_HACE: Readonly<Record<Clase, string>> = {
  leer: 'leer',
  escribir: 'escribir en',
  ejecutar: 'ejecutar lo que hay en',
};

/** «leer x (0x7f3a12345678)», «escribir en 0x1000». */
export const accionDelAcceso = (clase: Clase, direccion: bigint, variable?: string | null): string =>
  `${LO_QUE_HACE[clase]} ${(variable ?? null) === null ? hex(direccion) : `\`${variable}\` (${hex(direccion)})`}`;

function describirOrden(estado: EstadoDeTraduccion, orden: Orden): string {
  if (estado.nucleos[orden.nucleo] === undefined)
    return `Manda algo al núcleo ${orden.nucleo}, que no existe`;
  const nucleo = `El núcleo ${orden.nucleo}`;
  switch (orden.tipo) {
    case 'acceder':
      return `${nucleo} quiere ${accionDelAcceso(orden.clase, orden.direccion, orden.variable)}`;
    case 'cambiar-de-proceso':
      return `${nucleo} deja el proceso ${estado.nucleos[orden.nucleo]?.proceso ?? ''} y pasa al proceso ${orden.proceso}`;
    case 'quitar':
      return `El sistema operativo, en el núcleo ${orden.nucleo}, le quita al proceso ${estado.nucleos[orden.nucleo]?.proceso ?? ''} la página de ${hex(orden.direccion)}`;
    case 'dar':
      return `El sistema operativo, en el núcleo ${orden.nucleo}, le da al proceso ${orden.proceso} el marco ${hex(orden.marco)}`;
    case 'vaciar':
      return `${nucleo} vacía su TLB`;
  }
}

function describirTarea(estado: EstadoDeTraduccion, nucleo: number, tarea: Tarea): string {
  const quien = `El núcleo ${nucleo}`;
  if (tarea.tipo === 'quitar') {
    const direccion = hex(tarea.orden.direccion);
    switch (tarea.fase) {
      case 'invalidar':
        return `${quien} borra ${direccion} de su TLB`;
      case 'avisar':
        return `${quien} avisa a los demás de que ${direccion} ya no vale`;
      case 'esperar':
      case 'soltar':
        return estaEsperando(estado, nucleo)
          ? `${quien} espera a que contesten los demás`
          : `${quien} suelta el marco ${hex(tarea.marco)}`;
    }
  }
  switch (tarea.fase) {
    case 'tlb1':
      return `${quien} mira en la TLB pequeña`;
    case 'tlb2':
      return `${quien} mira en la TLB grande`;
    case 'niveles':
      return `${quien} mira si recuerda alguna tabla del camino`;
    case 'tabla':
      return `${quien} lee una línea ${deLaTabla(arquitecturaDe(estado).niveles[tarea.nivel]?.nombre ?? '')}`;
    case 'dato':
      return `${quien} llega a ${hex(tarea.traduccion?.fisica ?? 0n)}`;
  }
}

function describirPaso(estado: EstadoDeTraduccion, indice: number): string {
  const tarea = estado.nucleos[indice]?.tarea ?? null;
  if (tarea !== null) return describirTarea(estado, indice, tarea);
  const orden = ordenPendiente(estado, indice);
  return orden === undefined ? `El núcleo ${indice} no tiene nada que hacer` : describirOrden(estado, orden);
}

export function describir(accion: AccionDeTraduccion, estado: EstadoDeTraduccion): string {
  switch (accion.tipo) {
    case 'paso':
      return describirPaso(estado, accion.nucleo);
    case 'orden-entera': {
      const tarea = estado.nucleos[accion.nucleo]?.tarea ?? null;
      return tarea === null
        ? describirPaso(estado, accion.nucleo)
        : `El núcleo ${accion.nucleo} termina lo que tiene a medias`;
    }
    case 'atender-aviso': {
      const [aviso] = estado.nucleos[accion.nucleo]?.avisos ?? [];
      return aviso === undefined
        ? `El núcleo ${accion.nucleo} mira si tiene avisos`
        : `El núcleo ${accion.nucleo} atiende el aviso del núcleo ${aviso.de}`;
    }
    case 'mandar':
      return describirOrden(estado, accion.orden);
    case 'escribir-direccion':
      return `Mira la dirección ${hex(accion.direccion)}`;
    case 'cambiar-bit':
      return `Cambia el bit ${accion.bit} de la dirección`;
    case 'cambiar-bit-de-linea':
      return `Cambia el bit ${accion.bit} de la línea ${accion.linea} de la tabla del marco ${hex(accion.marco)}`;
  }
}

export const describirMomento = (accesos: number): string =>
  unaOVarias(accesos, 'acceso a la RAM', 'accesos a la RAM');

const NO_PROCEDE: Readonly<Record<MotivoDeNoProceder, string>> = {
  'nucleo-desconocido': 'No hay ningún núcleo con ese número.',
  'proceso-desconocido': 'No hay ningún proceso que se llame así.',
  'nada-que-hacer': 'Ese núcleo ya ha hecho todo lo que tenía que hacer.',
  'a-medias': 'Ese núcleo tiene algo a medias: primero hay que terminarlo.',
  esperando: 'Todavía falta que conteste algún núcleo.',
  'sin-avisos': 'Ese núcleo no tiene ningún aviso pendiente.',
  'ya-corre': 'Ese proceso ya está corriendo en ese núcleo.',
  'direccion-imposible': 'Una dirección tiene 64 bits como mucho.',
  'bit-imposible': 'Los bits van del 0 al 63.',
  'sin-tabla': 'Ahí no hay ninguna tabla.',
  'sin-pagina': 'Esa dirección no lleva a ninguna página.',
  'marco-ocupado': 'Ese marco ya es de alguien.',
  'pagina-puesta': 'Esa dirección ya lleva a una página.',
};

const PROHIBIDO: Readonly<Record<Clase, string>> = {
  leer: 'leer',
  escribir: 'escribir',
  ejecutar: 'ejecutar',
};

function porQueFalla({
  fallo,
  linea,
  direccion,
  acceso,
  yaSePermite,
}: Extract<SucesoDeTraduccion, { tipo: 'excepcion' }>): string {
  const cual = linea === null ? '' : `La línea ${linea.linea} ${deLaTabla(linea.nombre)}`;
  switch (fallo.motivo) {
    case 'no-canonica':
      return `${hex(direccion)} no es una dirección válida, porque los bits que sobran por arriba no son todos iguales.`;
    case 'ausente':
      return `${cual} no es válida: esa dirección no lleva a ninguna página.`;
    case 'reservada':
      return `${cual} tiene encendido un bit que tiene que estar a cero.`;
    case 'sin-usar':
      return `${cual} lleva a la página, pero su bit de acceso está apagado.`;
    case 'permiso':
      if (yaSePermite) {
        return `El núcleo recuerda que esta página no se podía ${PROHIBIDO[acceso.clase]} en modo ${acceso.modo}, aunque las tablas ya lo permiten.`;
      }
      return `Esta página no se puede ${PROHIBIDO[acceso.clase]} en modo ${acceso.modo}${linea === null ? ', y la TLB ya lo sabía' : ''}.`;
  }
}

const alUsarlo = ({ clase }: Acceso, fisica: bigint, contenido: string | null): string => {
  if (clase === 'escribir') return `escribe en ${hex(fisica)}${contenido === null ? '' : `: «${contenido}»`}`;
  const verbo = clase === 'leer' ? 'lee' : 'ejecuta';
  return `${verbo} lo que hay en ${hex(fisica)}${contenido === null ? '' : `: «${contenido}»`}`;
};

const cuantoHaCostado = (lecturas: number): string =>
  lecturas === 0
    ? 'No ha hecho falta leer ninguna tabla.'
    : `Antes ha tenido que leer ${unaOVarias(lecturas, 'línea', 'líneas')} de las tablas.`;

const contarDe = (nombres: readonly string[]): string =>
  nombres.length === 0 ? 'está libre' : `es de ${enumerar(nombres)}`;

const enciende = (marcada: boolean, que: string): string =>
  marcada ? ` El procesador le enciende ${que}.` : '';

/** «2 traducciones y 3 líneas de tablas», o nada. */
const cuanto = ({ traducciones, lineas }: Recordado): string =>
  enumerar([
    ...(traducciones === 0 ? [] : [unaOVarias(traducciones, 'traducción', 'traducciones')]),
    ...(lineas === 0 ? [] : [unaOVarias(lineas, 'línea de tablas', 'líneas de tablas')]),
  ]);

const conNumero = (queda: Recordado): string =>
  cuanto(queda) === ''
    ? 'No recordaba nada.'
    : `Se queda lo que recordaba, ${cuanto(queda)}, con el número de su proceso.`;

const sinNumero = (olvida: Recordado, { traducciones }: Recordado): string => {
  const globales = traducciones === 1 ? 'Se queda la página global.' : 'Se quedan las páginas globales.';
  const olvidado =
    cuanto(olvida) === ''
      ? 'No había nada que olvidar.'
      : `Olvida lo que recordaba del otro: ${cuanto(olvida)}.`;
  return traducciones === 0 ? olvidado : `${olvidado} ${globales}`;
};

function contar(suceso: SucesoDeTraduccion): Narracion {
  switch (suceso.tipo) {
    case 'pide': {
      const { orden, proceso } = suceso;
      return {
        texto: `El núcleo ${orden.nucleo}, que corre el proceso ${proceso}, quiere ${accionDelAcceso(orden.clase, orden.direccion, orden.variable)} en modo ${orden.modo}.`,
        piezas: [idDeAcceso(orden.nucleo)],
      };
    }
    case 'tlb-acierta': {
      const { nucleo, cual, direccion, fisica, copia } = suceso;
      return {
        texto: `${mayuscula(nombreDeTlb(cual))} del núcleo ${nucleo} lo sabe: ${hex(direccion)} está en ${hex(fisica)}.${copia ? ' Lo apunta también en la pequeña.' : ''}`,
        piezas: [idDeAcceso(nucleo), 'cuentas'],
      };
    }
    case 'tlb-falla':
      return {
        texto: `${mayuscula(nombreDeTlb(suceso.cual))} del núcleo ${suceso.nucleo} no sabe dónde está la página de ${hex(suceso.direccion)}.`,
        piezas: [idDeAcceso(suceso.nucleo)],
      };
    case 'limpia-en-tlb':
      return {
        texto: `La TLB sabe dónde está la página de ${hex(suceso.direccion)}, pero la tiene por limpia. Antes de escribir hay que volver a la tabla para encender su bit de modificada.`,
        piezas: [idDeAcceso(suceso.nucleo)],
      };
    case 'nivel-recordado':
      return {
        texto: `El núcleo ${suceso.nucleo} recuerda dónde está ${laTabla(suceso.nivel)} de esta dirección, en el marco ${hex(suceso.marco)}, y se ahorra leer ${unaOVarias(suceso.ahorradas, 'línea', 'líneas')}.`,
        piezas: [idDeAcceso(suceso.nucleo), 'cuentas'],
      };
    case 'nivel-olvidado':
      return {
        texto: `El núcleo ${suceso.nucleo} tampoco recuerda ninguna tabla del camino: hay que empezar por la primera.`,
        piezas: [idDeAcceso(suceso.nucleo)],
      };
    case 'linea-lleva-a-tabla':
      return {
        texto: `La línea ${suceso.linea} ${deLaTabla(suceso.nombre)} dice que la tabla siguiente, ${unaTabla(suceso.siguiente)}, está en el marco ${hex(suceso.hacia)}.${enciende(suceso.marcada, 'el bit de acceso')}`,
        piezas: [
          idDeAcceso(suceso.nucleo),
          'cuentas',
          ...(suceso.marcada && suceso.seVe ? [idDeLinea(suceso)] : []),
          ...(suceso.recordada ? [idDeNiveles(suceso.nucleo)] : []),
        ],
      };
    case 'linea-lleva-a-pagina':
      return {
        texto: `La línea ${suceso.linea} ${deLaTabla(suceso.nombre)} lleva a una página de ${tamano(2 ** suceso.bits)}, en el marco ${hex(suceso.hacia)}. Con el desplazamiento detrás, la dirección física es ${hex(suceso.fisica)}.${suceso.enTlb ? ' La TLB lo apunta para la próxima vez.' : ''}`,
        piezas: [
          idDeAcceso(suceso.nucleo),
          'cuentas',
          ...(suceso.marcada && suceso.seVe ? [idDeLinea(suceso)] : []),
        ],
      };
    case 'excepcion':
      return {
        texto: `${porQueFalla(suceso)} El acceso se detiene y el sistema operativo recibe ${suceso.recibe}.${suceso.olvida ? ' El procesador borra de la TLB lo que supiera de esa página.' : ''}`,
        piezas: ['cuentas'],
      };
    case 'dato': {
      const { nucleo, proceso, acceso, fisica, contenido, lecturas, ajeno } = suceso;
      const aviso = ajeno === null ? '' : ` Ese marco ya no es de ${proceso}: ${contarDe(ajeno)}.`;
      return {
        texto: `El núcleo ${nucleo} ${alUsarlo(acceso, fisica, contenido)}. ${cuantoHaCostado(lecturas)}${aviso}`,
        piezas: ['cuentas'],
      };
    }
    case 'cambia-de-proceso': {
      const { nucleo, proceso, registro, marco, olvida, queda, conIdentificador } = suceso;
      return {
        texto: `El núcleo ${nucleo} pasa al proceso ${proceso}: ${registro} apunta ahora a su primera tabla, en el marco ${hex(marco)}. ${conIdentificador ? conNumero(queda) : sinNumero(olvida, queda)}`,
        piezas: [idDeNucleo(nucleo), idDeRegistro(nucleo)],
      };
    }
    case 'linea-borrada':
      return {
        texto: `El sistema operativo borra la línea que llevaba a la página de ${hex(suceso.direccion)}, que deja de ser de ${suceso.proceso}. Las TLB todavía no lo saben.`,
        piezas: [idDeLinea(suceso), idDeAcceso(suceso.nucleo)],
      };
    case 'invalida': {
      const { nucleo, direccion, instruccion, estaba, avisoDe } = suceso;
      const porque = avisoDe === null ? '' : `${estaba ? '' : ','} y contesta al núcleo ${avisoDe}`;
      return {
        texto: `El núcleo ${nucleo} usa ${instruccion} para borrar de su TLB la página de ${hex(direccion)}${estaba ? '' : ', que no estaba en ella'}${porque}.`,
        piezas: avisoDe === null ? [idDeAcceso(nucleo)] : [idDeAvisos(nucleo)],
      };
    }
    case 'avisa': {
      const { nucleo, a, direccion } = suceso;
      const aQuien = a.length === 1 ? `al núcleo ${a.join('')}` : `a los núcleos ${enumerar(a.map(String))}`;
      return {
        texto: `El núcleo ${nucleo} avisa ${aQuien} de que la página de ${hex(direccion)} ya no vale, y espera a que ${a.length === 1 ? 'conteste' : 'contesten'}.`,
        piezas: [idDeAcceso(nucleo), 'cuentas', ...a.map(idDeAvisos)],
      };
    }
    case 'suelta':
      return {
        texto: `${suceso.avisando ? 'Ya han contestado todos. ' : ''}El marco ${hex(suceso.marco)} ${
          suceso.quedan.length === 0
            ? 'queda libre y se puede dar a otro.'
            : `sigue siendo de ${enumerar(suceso.quedan)} y todavía no se puede dar a otro.`
        }`,
        piezas: [idDeMarco(suceso.marco)],
      };
    case 'da':
      return {
        texto: `El sistema operativo le da al proceso ${suceso.proceso} el marco ${hex(suceso.hacia)}, para la página de ${hex(suceso.direccion)}.`,
        piezas: [idDeLinea(suceso), idDeMarco(suceso.hacia)],
      };
    case 'vacia':
      return {
        texto: `El núcleo ${suceso.nucleo} vacía su TLB${cuanto(suceso.olvida) === '' ? ', que ya estaba vacía' : `: olvida ${cuanto(suceso.olvida)}`}.`,
      };
    case 'direccion-escrita':
      return { texto: `Ahora miras la dirección ${hex(suceso.direccion)}.`, piezas: ['direccion'] };
    case 'bit-cambiado': {
      const { bit, direccion, trozo, canonica } = suceso;
      return {
        texto: `El bit ${bit} es del trozo «${minuscula(trozo.nombre)}», que ahora vale ${trozo.valor}. La dirección es ${hex(direccion)}${canonica ? '' : ', que no es válida: los bits que sobran por arriba no son todos iguales'}.`,
        piezas: [trozo.id],
      };
    }
    case 'linea-retocada':
      return {
        texto: `El bit ${suceso.bit} de la línea ${suceso.linea} queda ${suceso.encendido ? 'encendido' : 'apagado'}. Las TLB siguen recordando lo que decía antes, si lo habían leído.`,
        piezas: [suceso.seVe ? idDeLinea(suceso) : idDeTabla(suceso.marco)],
      };
    case 'no-procede':
      return { texto: NO_PROCEDE[suceso.motivo] };
  }
}

/**
 * Cuando una orden se cumple en un solo paso, lo que estaba haciendo el núcleo y los avisos que manda
 * empiezan y acaban dentro de él: no se ven ni antes ni después, y no se pueden señalar.
 */
const PASAJERAS = /\/(?:tarea|avisos)$/u;
export function narrar(suceso: SucesoDeTraduccion): Narracion {
  const { piezas = [], ...resto } = contar(suceso);
  const visibles = suceso.deUnaVez === true ? piezas.filter((id) => !PASAJERAS.test(id)) : piezas;
  return visibles.length === 0 ? resto : { ...resto, piezas: visibles };
}
