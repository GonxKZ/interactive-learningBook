/**
 * Un programa de microcontrolador cuya pila llega hasta sus variables, con una región de la MPU en medio o sin
 * ella. Cada paso escribe todos los bytes seguidos a los que les pasa lo mismo.
 */
import { defectosDeRegion, primeraProhibida } from '#dominio/cortex-m/mpu.ts';
import type { ConfiguracionDeMpu, RegionDeMpu } from '#dominio/cortex-m/mpu.ts';
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Accion, Configuracion, Estado, Fallo, Hecho, Pisado, Rechazo, Suceso } from './estado.ts';
import {
  CAJA_LLENA,
  cerosDe,
  CON_RUIDO,
  escribir,
  estropeadas,
  leer,
  palabraEscrita,
  particulaDe,
  TODAS,
} from './memoria.ts';
import { cambiadas, examinar, PRIMER_NIVEL } from './piezas.ts';
import {
  BYTES_DE_CAJA,
  BYTES_DE_PARTICULA,
  BYTES_DE_PUNTOS,
  COLUMNAS,
  contiene,
  defectoDeSitio,
  FILAS,
  FIN_DE_SRAM,
  PARTICULAS,
  principioDeLosPuntos,
  principioDeLosRegistros,
  PROGRAMA,
  sePisan,
  SRAM,
  tramosDe,
} from './programa.ts';
import { describir, narrar } from './textos.ts';

interface Paso {
  readonly estado: Estado;
  readonly hechos: readonly Hecho[];
}

const iniciar = (configuracion: Configuracion): Estado => ({
  configuracion,
  fase: { tipo: 'llenar' },
  sram: CON_RUIDO,
  fallo: null,
  cuenta: null,
});

const mpuDe = ({ guardia }: Configuracion): ConfiguracionDeMpu => ({
  activa: guardia !== null,
  fondo: true,
  regiones: guardia === null ? [] : [guardia],
});

interface Tropiezo {
  readonly clase: 'mpu' | 'nadie';
  readonly direccion: number;
}

/** La primera dirección de un tramo en la que no se puede escribir. La MPU mira antes que la memoria. */
function tropiezo(configuracion: Configuracion, desde: number, cuantos: number): Tropiezo | null {
  const prohibida = primeraProhibida(mpuDe(configuracion), 'escribir', desde, cuantos);
  const sinMemoria = desde < SRAM ? desde : Math.max(desde, FIN_DE_SRAM);
  const hayMemoria = sinMemoria >= desde + cuantos;
  if (prohibida !== null && (hayMemoria || prohibida <= sinMemoria)) {
    return { clase: 'mpu', direccion: prohibida };
  }
  return hayMemoria ? null : { clase: 'nadie', direccion: sinMemoria };
}

/** Deja el programa parado. Se cuentan las partículas estropeadas hasta ese momento. */
function fallar(
  estado: Estado,
  tropiezos: Pick<Fallo, 'clase' | 'direccion'>,
  antes: readonly Hecho[] = [],
): Paso {
  const { clase, direccion } = tropiezos;
  const fallo: Fallo = { clase, direccion, estropeadas: estropeadas(estado).length };
  return { estado: { ...estado, fallo }, hechos: [...antes, { tipo: 'falla', fallo }] };
}

/** Escribe unos bytes y pasa a otra fase. */
const con = (estado: Estado, desde: number, bytes: string, fase: Estado['fase']): Estado => ({
  ...estado,
  fase,
  sram: escribir(estado.sram, desde, bytes),
});

function pisado({ configuracion }: Estado, direccion: number): Pisado {
  const { caja, quietas, registros } = tramosDe(configuracion);
  if (contiene(caja, direccion)) return 'caja';
  if (contiene(quietas, direccion)) return 'quietas';
  return contiene(registros, direccion) ? 'registros' : null;
}

function llenar(estado: Estado): Paso {
  const { configuracion } = estado;
  const problema = tropiezo(configuracion, configuracion.caja, BYTES_DE_CAJA);
  const cuantos = problema === null ? BYTES_DE_CAJA : problema.direccion - configuracion.caja;
  const lleno = con(estado, configuracion.caja, CAJA_LLENA.slice(0, 2 * cuantos), { tipo: 'guardar' });
  const hechos: readonly Hecho[] = [{ tipo: 'llena', particulas: Math.floor(cuantos / BYTES_DE_PARTICULA) }];
  return problema === null ? { estado: lleno, hechos } : fallar(lleno, problema, hechos);
}

function guardar(estado: Estado): Paso {
  const { pila } = estado.configuracion;
  const { desde, cuantos } = tramosDe(estado.configuracion).registros;
  const problema = tropiezo(estado.configuracion, desde, cuantos);
  if (problema !== null) return fallar(estado, problema);
  return {
    // El modelo no sabe qué valen, así que en la memoria no se nota.
    estado: { ...estado, fase: { tipo: 'borrar', desde: principioDeLosPuntos(pila) } },
    hechos: [{ tipo: 'guarda', en: principioDeLosRegistros(pila) }],
  };
}

/** Borra desde una dirección hasta donde empiece o acabe algo, para que cada paso cuente una sola cosa. */
function borrar(estado: Estado, desde: number): Paso {
  const { caja, quietas, puntos } = tramosDe(estado.configuracion);
  const final = puntos.desde + BYTES_DE_PUNTOS;
  const bordes = [caja, quietas].flatMap((tramo) => [tramo.desde, tramo.desde + tramo.cuantos]);
  const hasta = Math.min(final, ...bordes.filter((borde) => borde > desde));
  const problema = tropiezo(estado.configuracion, desde, hasta - desde);
  const cuantos = (problema?.direccion ?? hasta) - desde;
  if (problema !== null && cuantos === 0) return fallar(estado, problema);
  const borrado = con(
    estado,
    desde,
    cerosDe(cuantos),
    desde + cuantos === final ? { tipo: 'dibujar', desde: 0 } : { tipo: 'borrar', desde: desde + cuantos },
  );
  const hechos: readonly Hecho[] = [{ tipo: 'borra', desde, cuantos, pisa: pisado(estado, desde) }];
  return problema === null ? { estado: borrado, hechos } : fallar(borrado, problema, hechos);
}

/**
 * Dibuja partículas seguidas mientras sus puntos caigan en la misma clase de sitio, y para antes de la primera que
 * cambie o que no se pueda escribir. Así cada paso cuenta una sola cosa.
 */
function dibujar(estado: Estado, primera: number): Paso {
  const { configuracion } = estado;
  let { sram } = estado;
  let pisa: Pisado = null;
  let ultima = 0;
  let particula = primera;
  for (; particula < PARTICULAS; particula++) {
    // `puntos[i % FILAS][caja[i].x] = 1`, con lo que haya ahora en la caja, que los puntos anteriores pueden haber cambiado.
    const casilla = particulaDe(sram, configuracion, particula)?.casilla ?? 0;
    const direccion = principioDeLosPuntos(configuracion.pila) + (particula % FILAS) * COLUMNAS + casilla;
    const problema = tropiezo(configuracion, direccion, 1);
    const suyo = pisado(estado, direccion);
    if (particula === primera) {
      if (problema !== null) return fallar(estado, problema);
      pisa = suyo;
    } else if (problema !== null || suyo !== pisa) break;
    sram = escribir(sram, direccion, '01');
    ultima = direccion;
  }
  const fase: Estado['fase'] =
    particula === PARTICULAS ? { tipo: 'contar' } : { tipo: 'dibujar', desde: particula };
  return {
    estado: { ...estado, fase, sram },
    hechos: [{ tipo: 'dibuja', desde: primera, hasta: particula - 1, direccion: ultima, pisa }],
  };
}

const BYTES_DE_R7 = 4;

function contar(estado: Estado): Paso {
  const { configuracion, sram } = estado;
  const vuelta = principioDeLosRegistros(configuracion.pila) + BYTES_DE_R7;
  // De la dirección de vuelta solo se conocen los bytes en los que ha caído un punto.
  if (/[^·]/u.test(leer(sram, vuelta, 4))) return fallar(estado, { clase: 'vuelta', direccion: vuelta });
  const problema = tropiezo(configuracion, configuracion.quietas, 4);
  if (problema !== null) return fallar(estado, problema);
  const quietas = TODAS.filter((i) => particulaDe(sram, configuracion, i)?.sentido === 0).length;
  return {
    estado: {
      ...con(estado, configuracion.quietas, palabraEscrita(quietas), { tipo: 'fin' }),
      cuenta: quietas,
    },
    hechos: [{ tipo: 'cuenta', quietas }],
  };
}

function avanzar(estado: Estado): Paso {
  const { fase } = estado;
  if (estado.fallo !== null || fase.tipo === 'fin') return { estado, hechos: [{ tipo: 'acabado' }] };
  switch (fase.tipo) {
    case 'llenar':
      return llenar(estado);
    case 'guardar':
      return guardar(estado);
    case 'borrar':
      return borrar(estado, fase.desde);
    case 'dibujar':
      return dibujar(estado, fase.desde);
    case 'contar':
      return contar(estado);
  }
}

const rechazar = (estado: Estado, por: Rechazo): Paso => ({ estado, hechos: [{ tipo: 'rechaza', por }] });

function ponerRegion(estado: Estado, base: number, tamano: number): Paso {
  const region: RegionDeMpu = { numero: 0, base, tamano, permiso: 'nada', ejecutable: false };
  const [defecto] = defectosDeRegion(region);
  if (defecto !== undefined) return rechazar(estado, defecto === 'numero' ? 'tamano' : defecto);
  if (sePisan({ desde: base, cuantos: tamano }, { desde: PROGRAMA.base, cuantos: PROGRAMA.tamano })) {
    return rechazar(estado, 'tapa-el-programa');
  }
  return {
    estado: iniciar({ ...estado.configuracion, guardia: region }),
    hechos: [{ tipo: 'pone-region', region }],
  };
}

function aplicar(estado: Estado, accion: Accion): Paso {
  switch (accion.tipo) {
    case 'avanzar':
      return avanzar(estado);
    case 'colocar': {
      const configuracion = { ...estado.configuracion, [accion.que]: accion.en };
      const defecto = defectoDeSitio(configuracion);
      if (defecto !== null) return rechazar(estado, defecto);
      return { estado: iniciar(configuracion), hechos: [{ tipo: 'coloca', que: accion.que, en: accion.en }] };
    }
    case 'poner-region':
      return ponerRegion(estado, accion.base, accion.tamano);
    case 'quitar-region':
      if (estado.configuracion.guardia === null) return rechazar(estado, 'no-hay-region');
      return {
        estado: iniciar({ ...estado.configuracion, guardia: null }),
        hechos: [{ tipo: 'quita-region' }],
      };
  }
}

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  const { estado: despues, hechos } = aplicar(estado, accion);
  const piezas = cambiadas(estado, despues);
  return { estado: despues, sucesos: hechos.map((hecho) => ({ ...hecho, piezas })) };
}

/** Si la pantalla cabe sin tocar las variables. Entonces nadie debería escribir en ellas por error. */
function cabe({ configuracion }: Estado): boolean {
  const { caja, quietas, puntos } = tramosDe(configuracion);
  return !sePisan(puntos, caja) && !sePisan(puntos, quietas);
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-regiones-de-la-mpu',
  iniciar,
  reducir,
  siguiente: ({ fase, fallo }) => (fase.tipo === 'fin' || fallo !== null ? null : { tipo: 'avanzar' }),
  describir,
  narrar,
  piezas: () => PRIMER_NIVEL,
  examinar,
  invariantes: [
    {
      nombre: 'ninguna escritura que la MPU prohíbe llega a la memoria',
      seCumple: ({ configuracion: { guardia }, sram }) =>
        guardia === null || /^·*$/u.test(leer(sram, guardia.base, guardia.tamano)),
    },
    {
      nombre: 'dibujar no cambia ninguna partícula',
      exigible: cabe,
      seCumple: (estado) => estropeadas(estado).length === 0,
    },
  ],
};
