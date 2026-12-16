import { CARPETAS } from '../../compartido/identificadores.ts';
import type { IdCapitulo } from '../../compartido/identificadores.ts';
import { planificar } from '../capitulo.ts';
import type { BorradorDeCapitulo, PlanDeCapitulo, PlanDeVolumen } from '../capitulo.ts';

/** Un capítulo correcto y mínimo, al que cada prueba le cambia lo que le interesa. */
export function capitulo(id: IdCapitulo, extra: Partial<BorradorDeCapitulo> = {}): PlanDeCapitulo {
  return planificar({
    id,
    titulo: id,
    pregunta: '¿Por qué?',
    promesa: 'Sabrás',
    bloques: ['A'],
    temas: [{ id: 'unico', compromiso: 'Todo' }],
    prerrequisitos: [],
    terminos: [],
    fuentes: ['r1', 'r2'],
    laminas: [`lam-${id}`],
    ...extra,
  });
}

export function volumen(
  numero: PlanDeVolumen['numero'],
  ...capitulos: readonly PlanDeCapitulo[]
): PlanDeVolumen {
  return {
    numero,
    nombre: 'Silicio',
    titulo: 'T',
    resumen: 'R',
    carpetas: CARPETAS.filter((carpeta) => carpeta !== '00_fuentes_origen'),
    capitulos,
  };
}
