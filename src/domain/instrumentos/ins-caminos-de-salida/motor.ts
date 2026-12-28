/**
 * Una función que consigue tres cosas y las tiene que devolver. En cada llamada se elige si va bien o mal, y a partir de
 * ahí se ve por dónde se sale y qué se queda sin devolver.
 */
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Accion, Configuracion, Estado, Llamada, Suceso } from './estado.ts';
import { examinar, PRIMER_NIVEL } from './piezas.ts';
import { consigue, llamadaDe, llamadasDe, porDevolver } from './programa.ts';
import { describirAccion, narrar } from './textos.ts';

function llamar(estado: Estado, cual: Llamada, va: 'bien' | 'mal'): Transicion<Estado, Suceso> {
  const { version, tiene } = estado;
  if (va === 'mal') {
    return {
      estado: { ...estado, salePor: cual },
      sucesos: [{ tipo: 'llamada', cual, version, va, tiene, ultima: false }],
    };
  }
  const suyo = consigue(cual);
  const hechas = [...estado.hechas, cual];
  const ultima = hechas.length === llamadasDe(estado).length;
  const despues: Estado = {
    ...estado,
    hechas,
    tiene: suyo === null ? tiene : [...tiene, suyo],
    salePor: ultima ? 'final' : null,
  };
  return {
    estado: despues,
    sucesos: [{ tipo: 'llamada', cual, version, va, tiene: despues.tiene, ultima }],
  };
}

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  const no = (motivo: string): Transicion<Estado, Suceso> => ({
    estado,
    sucesos: [{ tipo: 'no-procede', motivo }],
  });
  if (estado.fuera) return no('La función ya ha acabado.');
  if (accion.tipo === 'llamar') {
    const cual = llamadaDe(estado);
    return cual === null ? no('Ya se está saliendo.') : llamar(estado, cual, accion.va);
  }
  if (estado.salePor === null) return no('Todavía no se sale.');
  const [cual] = porDevolver(estado);
  if (accion.tipo === 'devolver') {
    if (cual === undefined) return no('Por aquí no se devuelve nada más.');
    return {
      estado: {
        ...estado,
        tiene: estado.tiene.filter((uno) => uno !== cual),
        devueltos: [...estado.devueltos, cual],
      },
      sucesos: [{ tipo: 'devuelto', cual, version: estado.version }],
    };
  }
  if (cual !== undefined) return no('Antes de salir hay que acabar de limpiar.');
  return { estado: { ...estado, fuera: true }, sucesos: [{ tipo: 'salida', quedan: estado.tiene }] };
}

function alternativas(estado: Estado): readonly Accion[] {
  if (estado.fuera) return [];
  if (estado.salePor !== null) {
    return [porDevolver(estado).length > 0 ? { tipo: 'devolver' } : { tipo: 'salir' }];
  }
  return [
    { tipo: 'llamar', va: 'bien' },
    { tipo: 'llamar', va: 'mal' },
  ];
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-caminos-de-salida',
  iniciar: (configuracion) => ({
    ...configuracion,
    hechas: [],
    salePor: null,
    tiene: [],
    devueltos: [],
    fuera: false,
  }),
  reducir,
  siguiente: (estado) => {
    const [primera] = alternativas(estado);
    if (primera?.tipo !== 'llamar') return primera ?? null;
    return { tipo: 'llamar', va: llamadaDe(estado) === estado.falla ? 'mal' : 'bien' };
  },
  alternativas,
  describir: describirAccion,
  narrar,
  piezas: () => PRIMER_NIVEL,
  examinar,
  invariantes: [
    {
      nombre: 'se devuelve en el orden contrario al que se consiguió',
      seCumple: ({ devueltos }) => {
        const orden = ['archivo', 'bufer', 'cerrojo'];
        return devueltos.every(
          (cual, i) => i === 0 || orden.indexOf(cual) > orden.indexOf(devueltos[i - 1] ?? ''),
        );
      },
    },
    {
      nombre: 'al salir no queda nada por devolver',
      seCumple: ({ fuera, tiene }) => !fuera || tiene.length === 0,
      // Con un `return` en cada sitio se olvida, y una excepción no pasa por las etiquetas.
      exigible: ({ version, conAviso }) => version === 'objetos' || (version === 'goto' && !conAviso),
    },
  ],
};
