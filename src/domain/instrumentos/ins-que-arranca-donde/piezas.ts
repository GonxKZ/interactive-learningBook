/** Lo que se puede tocar: las traducciones del ejecutable, la tarjeta, el controlador y cómo ha acabado. */
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Configuracion, Estado, Final } from './instrumento.ts';
import {
  TARJETAS,
  conPunto,
  mirarCubin,
  mirarPtx,
  porQueNoVale,
  versionDeCuda,
  versionDePtx,
} from './reglas.ts';
import type { Motivo, Tarjeta, Virtual } from './reglas.ts';

type Datos = Pick<PiezaViva, 'nombre' | 'valor' | 'explicacion'> &
  Partial<Pick<PiezaViva, 'relaciones' | 'termino'>>;

export interface Traduccion {
  readonly id: string;
  readonly nombre: string;
  /** Lo que se sabe de ella en cada tarjeta, en el orden de `TARJETAS`. */
  readonly motivos: readonly Motivo[];
  readonly esPtx: boolean;
  readonly mirada: boolean;
}

const deCubin = (cubin: Tarjeta, mirada: boolean): Traduccion => ({
  id: `ejecutable/cubin-${cubin}`,
  nombre: `sm_${cubin}`,
  motivos: TARJETAS.map((tarjeta) => mirarCubin(cubin, tarjeta)),
  esPtx: false,
  mirada,
});

const dePtx = (virtual: Virtual, mirada: boolean): Traduccion => ({
  id: 'ejecutable/ptx',
  nombre: `compute_${virtual}`,
  motivos: TARJETAS.map((tarjeta) => mirarPtx(virtual, tarjeta)),
  esPtx: true,
  mirada,
});

export const traducciones = ({ con, miradas }: Estado): readonly Traduccion[] => [
  ...con.cubins.map((cubin, lugar) => deCubin(cubin, lugar < miradas)),
  ...(con.ptx === null ? [] : [dePtx(con.ptx, miradas > con.cubins.length)]),
];

/** De dónde sale lo que se ejecuta, si se ejecuta algo. */
export function usada({ final }: Estado): string | null {
  if (final?.tipo === 'con-cubin') return `ejecutable/cubin-${final.cubin}`;
  return final?.tipo === 'traducido' ? 'ejecutable/ptx' : null;
}

export const piezas = ({ final }: Estado): readonly string[] => [
  'ejecutable',
  'tarjeta',
  'controlador',
  ...(final === null ? [] : ['final']),
];

/** El 209 se quita con un cubin o con un PTX, pero el PTX solo sirve si este controlador sabe leerlo. */
function comoSeQuitaEl209({ tarjeta, compilador, controlador }: Configuracion): string {
  const esta = conPunto(tarjeta);
  return compilador <= controlador
    ? `Se arregla con un cubin que valga para una ${esta}, o con un PTX de la ${esta} o de una anterior.`
    : `Se arregla con un cubin que valga para una ${esta}. Con un PTX saldría el error 222, porque lo escribiría CUDA ${versionDeCuda(compilador)} y el controlador es de la ${versionDeCuda(controlador)}.`;
}

function alLanzar({ tipo }: Final, con: Configuracion): Pick<Datos, 'valor' | 'explicacion'> {
  switch (tipo) {
    case 'con-cubin':
      return {
        valor: 'arranca',
        explicacion: 'El cubin ya está en las instrucciones de la tarjeta y no hay que traducir nada.',
      };
    case 'traducido':
      return {
        valor: 'arranca',
        explicacion:
          'La primera vez tarda más, porque hay que traducir. Lo traducido se guarda para las siguientes.',
      };
    case 'sin-nada-que-valga':
      return {
        valor: 'error 209',
        explicacion: `El mensaje es «no kernel image is available for execution on the device». ${comoSeQuitaEl209(con)}`,
      };
    case 'ptx-demasiado-nuevo':
      return {
        valor: 'error 222',
        explicacion:
          'El mensaje es «the provided PTX was compiled with an unsupported toolchain». Se arregla con un cubin para esta tarjeta o con un controlador más nuevo.',
      };
    case 'vacio':
      return { valor: 'no lleva nada', explicacion: 'Hay que elegir al menos un cubin o un PTX.' };
  }
}

/** Por qué no sale de aquí lo que se ejecuta. Vacío si sale de aquí o si todavía no se sabe. */
function porQueNo({ con, final }: Estado, una: Traduccion, motivo: Motivo): string {
  if (una.mirada && motivo !== 'vale') {
    const suya = una.nombre.replace(/^\D+(\d)(\d+)a?$/u, '$1.$2');
    return `Aquí no vale, porque ${porQueNoVale(motivo, suya, con.tarjeta)}. `;
  }
  if (final?.tipo === 'ptx-demasiado-nuevo' && una.esPtx)
    return `Para esta tarjeta vale, pero no se ha traducido, porque este controlador lee hasta PTX ${versionDePtx(con.controlador)}. `;
  if (final?.tipo !== 'con-cubin' || una.nombre === `sm_${final.cubin}`) return '';
  return una.esPtx
    ? 'No se ha usado, porque hay un cubin que vale. '
    : `Aquí también vale, pero se ha usado el \`sm_${final.cubin}\`, que tiene el número más alto. `;
}

function deUnaTraduccion(estado: Estado, una: Traduccion): Datos {
  const { con } = estado;
  const motivo = una.motivos[TARJETAS.indexOf(con.tarjeta)];
  const valen = TARJETAS.filter((_, lugar) => una.motivos[lugar] === 'vale').map(conPunto);
  const donde = `De las cinco tarjetas del dibujo, vale para ${valen.length === 1 ? 'la' : 'las'} ${new Intl.ListFormat('es').format(valen)}.`;
  const porQue = motivo === undefined ? '' : porQueNo(estado, una, motivo);
  return {
    nombre: una.esPtx ? `PTX ${una.nombre}` : `Cubin ${una.nombre}`,
    valor: una.mirada ? (motivo === 'vale' ? 'sí' : 'no') : '–',
    explicacion: una.esPtx
      ? `${porQue}${donde} Lo ha escrito CUDA ${versionDeCuda(con.compilador)}, en PTX ${versionDePtx(con.compilador)}.`
      : `${porQue}${donde}`,
    ...(una.esPtx ? {} : { termino: 'cubin' }),
    relaciones:
      usada(estado) === una.id
        ? [
            {
              tipo: 'alimenta',
              hacia: 'tarjeta',
              explicacion: una.esPtx
                ? 'De aquí ha salido el código que se ejecuta.'
                : 'Es el que se ejecuta.',
            },
          ]
        : [],
  };
}

export function examinar(estado: Estado, id: string): PiezaViva | null {
  const { con, final } = estado;
  const todas = traducciones(estado);
  const una = todas.find((otra) => otra.id === id);
  if (una !== undefined)
    return { relaciones: [], ...deUnaTraduccion(estado, una), id, padre: 'ejecutable', partes: [] };
  const suelta = (datos: Datos, partes: readonly string[] = []): PiezaViva => ({
    relaciones: [],
    ...datos,
    id,
    padre: null,
    partes,
  });
  switch (id) {
    case 'ejecutable':
      return suelta(
        {
          nombre: 'El ejecutable',
          valor: `CUDA ${versionDeCuda(con.compilador)}`,
          explicacion: 'Lleva una copia del kernel por cada arquitectura que se pidió al compilar.',
          termino: 'fatbinario',
        },
        todas.map((otra) => otra.id),
      );
    case 'tarjeta':
      return suelta({
        nombre: 'La tarjeta',
        valor: conPunto(con.tarjeta),
        explicacion: `Es de la generación ${Math.floor(con.tarjeta / 10)}. Solo ejecuta instrucciones de su generación.`,
      });
    case 'controlador':
      return suelta({
        nombre: 'El controlador',
        valor: `CUDA ${versionDeCuda(con.controlador)}`,
        explicacion: `Lleva dentro un traductor, que lee hasta PTX ${versionDePtx(con.controlador)}.`,
        relaciones:
          con.ptx === null
            ? []
            : [
                {
                  tipo: 'traduce',
                  hacia: 'ejecutable/ptx',
                  explicacion:
                    con.compilador <= con.controlador
                      ? 'Puede hacerlo si hace falta.'
                      : 'No puede, porque está en una versión más nueva.',
                },
              ],
      });
    case 'final':
      return final === null ? null : suelta({ nombre: 'Al lanzar el kernel', ...alLanzar(final, con) });
    default:
      return null;
  }
}
