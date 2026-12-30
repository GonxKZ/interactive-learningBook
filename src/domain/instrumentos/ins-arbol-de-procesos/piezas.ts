/** Todo lo que el lector puede señalar: procesos, descriptores, archivos abiertos, tuberías y archivos. */
import type { PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { citarCodigo } from '#dominio/texto/marcado.ts';
import {
  abiertoDe,
  escribirLlamada,
  esElInterprete,
  esperaDe,
  extremosAbiertos,
  llamadaPendiente,
} from './maquina.ts';
import type { Abierto, Estado, Fin, Proceso } from './maquina.ts';

export const contar = (cuantos: number, uno: string, varios: string): string =>
  `${cuantos} ${cuantos === 1 ? uno : varios}`;

export const decirFin = (fin: Fin): string =>
  fin.clase === 'codigo' ? `con el código ${fin.codigo}` : `por la señal \`${fin.senal}\``;

const numeroDe = (id: string): string => id.split('-')[1]?.split('/')[0] ?? id;

const piezaDeProceso = ({ pid }: Proceso): string => `proceso-${pid}`;

function piezaDeArchivo(estado: Estado, nombre: string): string {
  return `archivo-${estado.archivos.findIndex((archivo) => archivo.nombre === nombre) + 1}`;
}

export const piezasDePrimerNivel = (estado: Estado): readonly string[] => [
  ...estado.procesos.map(piezaDeProceso),
  ...estado.tuberias.map(({ id }) => id),
  ...estado.abiertos.filter(({ clase }) => clase === 'archivo').map(({ id }) => id),
  ...estado.archivos.map((_, posicion) => `archivo-${posicion + 1}`),
  'terminal',
];

export function todasLasPiezas(estado: Estado): readonly string[] {
  return piezasDePrimerNivel(estado).flatMap((id) => [id, ...(examinar(estado, id)?.partes ?? [])]);
}

function destino(abierto: Abierto | undefined): string {
  switch (abierto?.clase) {
    case 'archivo':
      return `lleva a ${citarCodigo(abierto.nombre)}`;
    case 'lectura':
      return `lee de la tubería ${numeroDe(abierto.tuberia)}`;
    case 'escritura':
      return `escribe en la tubería ${numeroDe(abierto.tuberia)}`;
    case 'terminal':
    case undefined:
      return 'lleva a la terminal';
  }
}

function situacion(estado: Estado, proceso: Proceso): string {
  if (proceso.fin !== null) return 'zombi';
  if (esperaDe(estado, proceso) !== null) return 'bloqueado';
  return llamadaPendiente(proceso) === null ? 'en el indicador' : 'listo';
}

function explicarProceso(estado: Estado, proceso: Proceso): string {
  if (proceso.fin !== null) {
    return `Terminó ${decirFin(proceso.fin)}. El núcleo guarda ese dato hasta que bash llame a \`wait\`.`;
  }
  const llamada = llamadaPendiente(proceso);
  if (llamada === null) {
    return estado.error === null
      ? 'Ha recogido a todos sus hijos y espera la siguiente línea.'
      : `No ha entendido la línea. ${estado.error}`;
  }
  const quien = esElInterprete(proceso) ? 'El intérprete de órdenes.' : `Hijo del ${proceso.padre}.`;
  const espera = esperaDe(estado, proceso);
  if (espera === null) return `${quien} Lo siguiente que hará es ${citarCodigo(escribirLlamada(llamada))}.`;
  const motivos = {
    hijos: 'no ha terminado ninguno de sus hijos',
    datos: 'la tubería está vacía y todavía hay quien puede escribir en ella',
    hueco: 'en la tubería no cabe nada más',
  };
  return `${quien} Está parado en ${citarCodigo(escribirLlamada(llamada))} porque ${motivos[espera.clase]}.`;
}

function relacionesDeProceso(estado: Estado, proceso: Proceso): readonly RelacionViva[] {
  const espera = proceso.fin === null ? esperaDe(estado, proceso) : null;
  if (espera === null) return [];
  if (espera.clase === 'hijos') {
    return estado.procesos
      .filter(({ padre }) => padre === proceso.pid)
      .map((hijo) => ({
        tipo: 'espera',
        hacia: piezaDeProceso(hijo),
        explicacion: `\`wait\` no vuelve hasta que termine uno de los hijos, y el ${hijo.pid} (${hijo.nombre}) sigue en marcha.`,
      }));
  }
  return [
    {
      tipo: 'espera',
      hacia: espera.tuberia,
      explicacion:
        espera.clase === 'datos'
          ? 'Seguirá cuando lleguen datos o cuando se cierre el último extremo de escritura.'
          : 'Seguirá cuando alguien lea y deje sitio.',
    },
  ];
}

function examinarProceso(estado: Estado, proceso: Proceso): PiezaViva {
  const id = piezaDeProceso(proceso);
  return {
    id,
    padre: null,
    nombre: `Proceso ${proceso.pid}`,
    termino: 'proceso',
    valor: `${proceso.nombre}, ${situacion(estado, proceso)}`,
    explicacion: explicarProceso(estado, proceso),
    partes: proceso.descriptores.map(({ numero }) => `${id}/descriptor-${numero}`),
    relaciones: relacionesDeProceso(estado, proceso),
  };
}

const PAPELES = ['la entrada', 'la salida', 'los errores'];

function examinarDescriptor(estado: Estado, proceso: Proceso, numero: number): PiezaViva | null {
  const abierto = abiertoDe(estado, proceso, numero);
  if (abierto === undefined) return null;
  const padre = piezaDeProceso(proceso);
  const papel = PAPELES[numero];
  return {
    id: `${padre}/descriptor-${numero}`,
    padre,
    nombre: `Descriptor ${numero} del ${proceso.pid}`,
    termino: 'descriptor-de-archivo',
    valor: destino(abierto),
    explicacion:
      papel === undefined
        ? 'Un número que solo vale dentro de este proceso. Era el más pequeño libre cuando se abrió.'
        : `Por acuerdo entre los programas, el ${numero} es ${papel}.`,
    partes: [],
    relaciones: [
      {
        tipo: 'apunta',
        hacia: abierto.id,
        explicacion: 'Lo que el proceso lea o escriba con este número va a parar ahí.',
      },
    ],
  };
}

function examinarTuberia(estado: Estado, id: string): PiezaViva | null {
  const tuberia = estado.tuberias.find((candidata) => candidata.id === id);
  if (tuberia === undefined) return null;
  const extremos = (['lectura', 'escritura'] as const).filter((clase) =>
    estado.abiertos.some((abierto) => abierto.clase === clase && abierto.tuberia === id),
  );
  return {
    id,
    padre: null,
    nombre: `Tubería ${numeroDe(id)}`,
    valor: contar(tuberia.lineas.length, 'línea dentro', 'líneas dentro'),
    explicacion:
      tuberia.lineas.length === 0
        ? 'Un trozo de memoria del núcleo por el que pasan datos de un proceso a otro. Ahora está vacía.'
        : `Memoria del núcleo con lo que se ha escrito y nadie ha leído aún: ${citarCodigo(tuberia.lineas.join(' '))}.`,
    partes: extremos.map((clase) => `${id}/${clase}`),
    relaciones: [],
  };
}

function examinarExtremo(estado: Estado, tuberia: string, clase: 'lectura' | 'escritura'): PiezaViva | null {
  const cuantos = extremosAbiertos(estado, tuberia, clase);
  if (cuantos === 0) return null;
  return {
    id: `${tuberia}/${clase}`,
    padre: tuberia,
    nombre: `Extremo de ${clase} de la ${numeroDe(tuberia)}`,
    valor: contar(cuantos, 'descriptor', 'descriptores'),
    explicacion:
      clase === 'escritura'
        ? 'Mientras quede uno abierto, quien lee tiene que esperar, porque aún podría llegar algo.'
        : 'Cuando se cierre el último, a quien intente escribir lo matará `SIGPIPE`.',
    partes: [],
    relaciones: [],
  };
}

function examinarAbierto(estado: Estado, id: string): PiezaViva | null {
  const abierto = estado.abiertos.find((candidato) => candidato.id === id);
  if (abierto?.clase !== 'archivo') return null;
  return {
    id,
    padre: null,
    nombre: `Archivo abierto ${numeroDe(id)}`,
    valor: `línea ${abierto.posicion}`,
    explicacion:
      'Por dónde se va leyendo o escribiendo. Lo comparten todos los descriptores que se han copiado de este.',
    partes: [],
    relaciones: [
      {
        tipo: 'apunta',
        hacia: piezaDeArchivo(estado, abierto.nombre),
        explicacion: 'El archivo en el que se lee o se escribe.',
      },
    ],
  };
}

function examinarArchivo(estado: Estado, id: string): PiezaViva | null {
  const archivo = estado.archivos[Number(numeroDe(id)) - 1];
  if (archivo === undefined || !/^archivo-[1-9]\d*$/u.test(id)) return null;
  return {
    id,
    padre: null,
    nombre: citarCodigo(archivo.nombre),
    valor: contar(archivo.lineas.length, 'línea', 'líneas'),
    explicacion:
      archivo.lineas.length === 0
        ? 'Un archivo vacío de la carpeta en la que se ejecuta la orden.'
        : `Un archivo de la carpeta, que contiene ${citarCodigo(archivo.lineas.join(' '))}.`,
    partes: [],
    relaciones: [],
  };
}

const examinarTerminal = ({ terminal }: Estado): PiezaViva => ({
  id: 'terminal',
  padre: null,
  nombre: 'La terminal',
  valor: contar(terminal.length, 'línea en pantalla', 'líneas en pantalla'),
  explicacion:
    terminal.length === 0
      ? 'Todavía no ha escrito nadie en ella.'
      : `Lo que se ve en pantalla: ${citarCodigo(terminal.join(' '))}.`,
  partes: [],
  relaciones: [],
});

export function examinar(estado: Estado, id: string): PiezaViva | null {
  if (id === 'terminal') return examinarTerminal(estado);
  const [, pid, numero] = /^proceso-(\d+)(?:\/descriptor-(\d+))?$/u.exec(id) ?? [];
  if (pid !== undefined) {
    const proceso = estado.procesos.find((candidato) => piezaDeProceso(candidato) === `proceso-${pid}`);
    if (proceso === undefined) return null;
    return numero === undefined
      ? examinarProceso(estado, proceso)
      : examinarDescriptor(estado, proceso, Number(numero));
  }
  const [, tuberia, extremo] = /^(tuberia-\d+)\/(lectura|escritura)$/u.exec(id) ?? [];
  if (tuberia !== undefined) {
    return examinarExtremo(estado, tuberia, extremo === 'lectura' ? 'lectura' : 'escritura');
  }
  return examinarTuberia(estado, id) ?? examinarAbierto(estado, id) ?? examinarArchivo(estado, id);
}
