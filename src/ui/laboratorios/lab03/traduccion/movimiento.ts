/** Lo que se mueve de un paso a otro y lo que puede mandar el lector en la escena libre. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { elCamino, procesoMirado } from '#dominio/laboratorios/lab03/traduccion/consultas.ts';
import { mesaDeTraduccion } from '#dominio/laboratorios/lab03/traduccion/mesa.ts';
import {
  idDeAvisos,
  idDeLinea,
  idDeMarco,
  idDeNiveles,
  idDeNucleo,
  idDeRegistro,
  idDeTabla,
  idDeTlb,
} from '#dominio/laboratorios/lab03/traduccion/textos.ts';
import type {
  AccionDeTraduccion,
  EstadoDeTraduccion,
  SucesoDeTraduccion,
} from '#dominio/laboratorios/lab03/traduccion/tipos.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';
import { cifras, laMarcha, recordadasPor, tiritasDe } from './geometria.ts';

type Estado = EstadoDeTraduccion;

interface Paso {
  readonly sucesos: readonly SucesoDeTraduccion[];
  readonly anterior: Estado;
  readonly estado: Estado;
}

/** Lo que va de un sitio a otro, dicho con las piezas de las que puede salir y a las que puede llegar. */
interface Porte {
  readonly desde: readonly IdPieza[];
  readonly hacia: readonly IdPieza[];
  readonly que: string;
}

const pagina = (direccion: bigint): string => cifras(direccion >> 12n);

/** El marco en el que empieza la página, que si es grande no es el de la dirección física. */
const elMarco = (estado: Estado, fisica: bigint): number =>
  laMarcha(estado)?.traduccion?.marco ?? Number(fisica >> 12n);

/** «#PF», sin el código: el resto lo cuenta la leyenda. */
const aviso = (recibe: string): string => recibe.replace(/ con el código.*$/u, '');

/** Lo que mueve un suceso, en el orden en que se mueve. */
function portesDe(suceso: SucesoDeTraduccion, { anterior, estado }: Paso): readonly Porte[] {
  switch (suceso.tipo) {
    case 'tlb-falla':
      return [
        {
          desde: ['direccion'],
          hacia: [idDeTlb(suceso.nucleo, suceso.cual)],
          que: `${pagina(suceso.direccion)}?`,
        },
      ];
    case 'tlb-acierta': {
      const { nucleo, cual, direccion, fisica } = suceso;
      const tlb = idDeTlb(nucleo, cual);
      // La que se acaba de usar pasa a ser la primera.
      const suya = tiritasDe(estado, nucleo, 1)[0]?.id ?? tlb;
      const marco = elMarco(estado, fisica);
      return [
        { desde: ['direccion'], hacia: [suya, tlb], que: `${pagina(direccion)}?` },
        { desde: [suya, tlb], hacia: [idDeMarco(marco), 'ram'], que: cifras(marco) },
      ];
    }
    case 'nivel-olvidado':
      return [{ desde: ['direccion'], hacia: [idDeNiveles(suceso.nucleo)], que: '¿alguna tabla?' }];
    case 'nivel-recordado': {
      const { nucleo, marco } = suceso;
      const suyo = recordadasPor(anterior, nucleo).find((una) => una.marco === cifras(marco))?.id;
      return [
        {
          desde: [suyo ?? '', idDeNiveles(nucleo)],
          hacia: [idDeTabla(marco)],
          que: cifras(marco),
        },
      ];
    }
    case 'linea-lleva-a-tabla':
      return [
        {
          desde: [idDeLinea(suceso), idDeTabla(suceso.marco)],
          hacia: [idDeTabla(suceso.hacia)],
          que: cifras(suceso.hacia),
        },
      ];
    case 'linea-lleva-a-pagina': {
      const linea = [idDeLinea(suceso), idDeTabla(suceso.marco)];
      const marco = cifras(suceso.hacia);
      const apuntada = tiritasDe(estado, suceso.nucleo, 1)[0]?.id;
      return [
        { desde: linea, hacia: [idDeMarco(suceso.hacia), 'ram'], que: marco },
        ...(suceso.enTlb && apuntada !== undefined ? [{ desde: linea, hacia: [apuntada], que: marco }] : []),
      ];
    }
    case 'dato': {
      const { nucleo, acceso, contenido, fisica } = suceso;
      const [marco, suyo] = [[idDeMarco(elMarco(estado, fisica)), 'ram'], [idDeNucleo(nucleo)]];
      const que = contenido ?? 'el dato';
      return [
        acceso.clase === 'escribir' ? { desde: suyo, hacia: marco, que } : { desde: marco, hacia: suyo, que },
      ];
    }
    case 'excepcion': {
      const { nucleo, linea, recibe } = suceso;
      const desde = linea === null ? [idDeTlb(nucleo, 1), 'direccion'] : [idDeLinea(linea)];
      return [{ desde, hacia: [idDeNucleo(nucleo)], que: aviso(recibe) }];
    }
    case 'cambia-de-proceso':
      return [
        {
          desde: [idDeTabla(suceso.marco)],
          hacia: [idDeRegistro(suceso.nucleo)],
          que: cifras(suceso.marco),
        },
      ];
    case 'linea-borrada':
      return [{ desde: [idDeNucleo(suceso.nucleo)], hacia: [idDeLinea(suceso)], que: '0' }];
    case 'avisa':
      return suceso.a.map((otro) => ({
        desde: [idDeNucleo(suceso.nucleo)],
        hacia: [idDeAvisos(otro)],
        que: `olvida ${pagina(suceso.direccion)}`,
      }));
    case 'invalida':
      return suceso.avisoDe === null
        ? []
        : [{ desde: [idDeNucleo(suceso.nucleo)], hacia: [idDeNucleo(suceso.avisoDe)], que: 'olvidada' }];
    case 'suelta':
      return suceso.quedan.length > 0
        ? []
        : [{ desde: [idDeNucleo(suceso.nucleo)], hacia: [idDeMarco(suceso.marco)], que: 'libre' }];
    case 'da':
      return [
        { desde: [idDeMarco(suceso.hacia), 'ram'], hacia: [idDeLinea(suceso)], que: cifras(suceso.hacia) },
      ];
    case 'pide':
    case 'limpia-en-tlb':
    case 'vacia':
    case 'direccion-escrita':
    case 'bit-cambiado':
    case 'linea-retocada':
    case 'no-procede':
      return [];
  }
}

/** Lo que queda del paso para que se vea llegar lo último. */
const ACABA = 0.95;

/** Cada dato sale de donde estaba y llega adonde va, uno detrás de otro. */
export function viajes(paso: Paso): readonly Viaje[] {
  const { motor } = mesaDeTraduccion;
  const primeraEn = (cuando: Estado, ids: readonly IdPieza[]): IdPieza | undefined =>
    ids.find((id) => motor.examinar(cuando, id) !== null);
  const tandas = paso.sucesos
    .map((suceso) =>
      portesDe(suceso, paso).flatMap(({ desde, hacia, que }) => {
        const [sale, llega] = [primeraEn(paso.anterior, desde), primeraEn(paso.estado, hacia)];
        return sale === undefined || llega === undefined ? [] : [{ desde: sale, hacia: llega, que }];
      }),
    )
    .flat();
  const cada = ACABA / tandas.length;
  return tandas.map((viaje, lugar) => ({ ...viaje, tramo: [lugar * cada, (lugar + 1) * cada] }));
}

/** Lo que se le puede pedir a un núcleo que no está haciendo nada, si la escena lo deja. */
export function accionesDelLector(estado: Estado): readonly AccionDeTraduccion[] {
  const { nucleo } = estado.mirada;
  const suyo = estado.nucleos[nucleo];
  if (estado.configuracion.seRetoca !== 'todo' || suyo === undefined || suyo.tarea !== null) return [];
  const { direccion } = estado;
  const acceso = { tipo: 'acceder', nucleo, direccion, modo: 'usuario' } as const;
  const otro = estado.configuracion.procesos.find(({ nombre }) => nombre !== suyo.proceso);
  const recuerdaAlgo = suyo.tlb1.length + suyo.tlb2.length + suyo.niveles.length > 0;
  const tieneLaPagina = procesoMirado(estado) === suyo.proceso && elCamino(estado).final.clase === 'pagina';
  return [
    { tipo: 'mandar', orden: { ...acceso, clase: 'leer' } },
    { tipo: 'mandar', orden: { ...acceso, clase: 'escribir', valor: 'lo que has escrito tú' } },
    ...(otro === undefined
      ? []
      : [{ tipo: 'mandar', orden: { tipo: 'cambiar-de-proceso', nucleo, proceso: otro.nombre } } as const]),
    ...(tieneLaPagina ? [{ tipo: 'mandar', orden: { tipo: 'quitar', nucleo, direccion } } as const] : []),
    ...(recuerdaAlgo ? [{ tipo: 'mandar', orden: { tipo: 'vaciar', nucleo } } as const] : []),
  ];
}
