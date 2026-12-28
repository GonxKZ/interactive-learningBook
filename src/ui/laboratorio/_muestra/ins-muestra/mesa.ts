/**
 * El instrumento de la galería: dos hilos que suman uno a la misma cuenta, con cerrojo o sin él. Es pequeño
 * y usa todo lo que ofrece el banco: alternativas, comparación, pregunta, ajustes, piezas que cambian de sitio
 * y datos que viajan.
 */
import type { Mesa, Motor, PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';

export interface Configuracion {
  readonly conCerrojo: boolean;
}

/** Lo que hace un hilo, en orden. */
export const INSTRUCCIONES = {
  coge: 'coge el cerrojo',
  lee: 'lee la cuenta',
  suma: 'suma uno a su copia',
  escribe: 'escribe la cuenta',
  suelta: 'suelta el cerrojo',
} as const;
export type Instruccion = keyof typeof INSTRUCCIONES;

export interface Hilo {
  readonly hechas: number;
  /** La copia de la cuenta que tiene en su registro; `null` si aún no la ha leído. */
  readonly copia: number | null;
}

export interface Estado {
  readonly programa: readonly Instruccion[];
  readonly hilos: readonly [Hilo, Hilo];
  readonly cuenta: number;
  /** Quién tiene el cerrojo. */
  readonly dueno: number | null;
}

export type Suceso =
  | { readonly tipo: 'hace'; readonly hilo: number; readonly que: Instruccion; readonly valor: number | null }
  | { readonly tipo: 'no-puede'; readonly hilo: number };

/** Las que lleva el programa más largo. El dibujo guarda sitio para todas. */
export const CON: readonly Instruccion[] = ['coge', 'lee', 'suma', 'escribe', 'suelta'];
const SIN: readonly Instruccion[] = ['lee', 'suma', 'escribe'];

export const conCerrojoDe = ({ programa }: Estado): boolean => programa.includes('coge');

const siguienteDe = ({ programa, hilos }: Estado, hilo: number): Instruccion | undefined => {
  const suyo = hilos[hilo];
  return suyo === undefined ? undefined : programa[suyo.hechas];
};

const puede = (estado: Estado, hilo: number): boolean => {
  const que = siguienteDe(estado, hilo);
  return que !== undefined && (que !== 'coge' || estado.dueno === null);
};

function ejecutar(estado: Estado, hilo: number, que: Instruccion): Estado {
  const [uno, otro] = estado.hilos;
  const antes = hilo === 0 ? uno : otro;
  const copia = que === 'lee' ? estado.cuenta : que === 'suma' ? (antes.copia ?? 0) + 1 : antes.copia;
  const nuevo: Hilo = { hechas: antes.hechas + 1, copia };
  return {
    ...estado,
    hilos: hilo === 0 ? [nuevo, otro] : [uno, nuevo],
    cuenta: que === 'escribe' ? (antes.copia ?? 0) : estado.cuenta,
    dueno: que === 'coge' ? hilo : que === 'suelta' ? null : estado.dueno,
  };
}

function examinar(estado: Estado, id: string): PiezaViva | null {
  const { hilos, cuenta, dueno, programa } = estado;
  if (id === 'cuenta') {
    return {
      id,
      padre: null,
      nombre: 'La cuenta',
      valor: String(cuenta),
      explicacion: 'Está en la memoria que comparten los dos hilos.',
      partes: [],
      relaciones: [],
    };
  }
  if (id === 'cerrojo') {
    if (!conCerrojoDe(estado)) return null;
    return {
      id,
      padre: null,
      nombre: 'El cerrojo',
      valor: dueno === null ? 'libre' : `lo tiene el hilo ${dueno + 1}`,
      explicacion: 'Solo lo puede tener un hilo. El otro espera hasta que lo suelte.',
      partes: [],
      relaciones: [
        { tipo: 'protege', hacia: 'cuenta', explicacion: 'Mientras uno lo tiene, nadie más la toca.' },
      ],
    };
  }
  const [, numero = '', parte] = /^hilo-([12])(\/copia)?$/u.exec(id) ?? [];
  const hilo = hilos[Number(numero) - 1];
  if (hilo === undefined) return null;
  if (parte !== undefined) {
    return {
      id,
      padre: `hilo-${numero}`,
      nombre: `La copia del hilo ${numero}`,
      valor: hilo.copia === null ? 'vacía' : String(hilo.copia),
      explicacion: 'El registro donde el hilo hace la suma. Los demás no lo ven.',
      partes: [],
      relaciones: [
        {
          tipo: 'copia',
          hacia: 'cuenta',
          explicacion: 'La cuenta puede cambiar después sin que la copia se entere.',
        },
      ],
    };
  }
  const siguiente = programa[hilo.hechas];
  return {
    id,
    padre: null,
    nombre: `Hilo ${numero}`,
    valor: siguiente === undefined ? 'ha terminado' : `lo siguiente que hace: ${INSTRUCCIONES[siguiente]}`,
    explicacion: 'Lee la cuenta, suma uno en su registro y la vuelve a escribir. Son tres pasos.',
    partes: [`hilo-${numero}/copia`],
    relaciones: [],
  };
}

const alternativas = (estado: Estado): readonly number[] => [0, 1].filter((hilo) => puede(estado, hilo));

const motor: Motor<Configuracion, Estado, number, Suceso> = {
  id: 'ins-muestra',
  iniciar: ({ conCerrojo }) => ({
    programa: conCerrojo ? CON : SIN,
    hilos: [
      { hechas: 0, copia: null },
      { hechas: 0, copia: null },
    ],
    cuenta: 0,
    dueno: null,
  }),
  reducir: (estado, hilo) => {
    const que = siguienteDe(estado, hilo);
    if (que === undefined || !puede(estado, hilo)) return { estado, sucesos: [{ tipo: 'no-puede', hilo }] };
    const nuevo = ejecutar(estado, hilo, que);
    const valor = que === 'escribe' ? nuevo.cuenta : (nuevo.hilos[hilo]?.copia ?? null);
    return { estado: nuevo, sucesos: [{ tipo: 'hace', hilo, que, valor }] };
  },
  // Por turnos, que es como más daño hace la falta de cerrojo.
  siguiente: (estado) => {
    const posibles = alternativas(estado);
    const [uno, otro] = estado.hilos;
    const elegido = uno.hechas <= otro.hechas ? 0 : 1;
    return posibles.includes(elegido) ? elegido : (posibles[0] ?? null);
  },
  alternativas,
  describir: (hilo, estado) => {
    const que = siguienteDe(estado, hilo);
    return `El hilo ${hilo + 1} ${que === undefined ? 'no hace nada' : INSTRUCCIONES[que]}`;
  },
  narrar: (suceso) => {
    const quien = `El hilo ${suceso.hilo + 1}`;
    const suyo = `hilo-${suceso.hilo + 1}`;
    if (suceso.tipo === 'no-puede') return { texto: `${quien} no puede seguir ahora.` };
    switch (suceso.que) {
      case 'coge':
        return { texto: `${quien} coge el cerrojo.`, piezas: [suyo, 'cerrojo'] };
      case 'lee':
        return { texto: `${quien} lee un ${suceso.valor ?? 0}.`, piezas: [suyo, `${suyo}/copia`] };
      case 'suma':
        return {
          texto: `${quien} suma uno y tiene un ${suceso.valor ?? 0}.`,
          piezas: [suyo, `${suyo}/copia`],
        };
      case 'escribe':
        return { texto: `${quien} escribe un ${suceso.valor ?? 0} en la cuenta.`, piezas: [suyo, 'cuenta'] };
      case 'suelta':
        return { texto: `${quien} suelta el cerrojo.`, piezas: [suyo, 'cerrojo'] };
    }
  },
  piezas: (estado) =>
    conCerrojoDe(estado) ? ['hilo-1', 'cuenta', 'cerrojo', 'hilo-2'] : ['hilo-1', 'cuenta', 'hilo-2'],
  examinar,
  invariantes: [
    {
      nombre: 'no se pierde ninguna suma',
      seCumple: ({ cuenta, hilos, programa }) =>
        cuenta === hilos.filter(({ hechas }) => hechas > programa.indexOf('escribe')).length,
      exigible: conCerrojoDe,
    },
  ],
};

export const mesaDeMuestra: Mesa<Configuracion, Estado, number, Suceso> = {
  ficha: {
    id: 'ins-muestra',
    titulo: 'Dos hilos y una cuenta',
    resumen: 'Dos hilos suman uno a la misma cuenta. Sin cerrojo, a veces se pierde una suma.',
    representa: ['Sumar uno son tres pasos: leer, sumar y escribir.'],
    omite: ['Las cachés y el orden en que el procesador hace visibles las escrituras.'],
    fuentes: [{ recurso: 'ostep', lugar: 'cap. 26' }],
  },
  motor,
  escenarios: [
    {
      id: 'elige-el-orden',
      titulo: 'Elige tú el orden',
      invitacion: 'En cada paso decides qué hilo avanza. Intenta que la cuenta acabe en 1.',
      configuracion: { conCerrojo: false },
      horizonte: 6,
      fotogramas: [0, 2, 6],
      prediccion: {
        pregunta: '¿Puede acabar la cuenta en 1 si los dos hilos le suman uno?',
        opciones: ['Sí', 'No, siempre acaba en 2'],
        segun: 'todas-las-historias',
        correcta: (finales) => (finales.some(({ estado }) => estado.cuenta === 1) ? 0 : 1),
        explicacion: (finales) => {
          const cuentas = [...new Set(finales.map(({ estado }) => estado.cuenta))].sort((a, b) => a - b);
          return `Según el orden, acaba en ${cuentas.join(' o en ')}. Si los dos leen antes de que ninguno escriba, los dos escriben lo mismo.`;
        },
      },
    },
    {
      id: 'con-y-sin',
      titulo: 'Con cerrojo y sin él',
      invitacion: 'Los dos hilos avanzan por turnos. Compara cómo acaba cada cuenta.',
      configuracion: { conCerrojo: true },
      comparar: { rotulos: ['Con cerrojo', 'Sin cerrojo'], configuracion: { conCerrojo: false } },
      horizonte: 12,
      fotogramas: [0, 4, 10],
    },
    {
      id: 'libre',
      titulo: 'Como tú quieras',
      invitacion: 'Pon o quita el cerrojo y decide el orden.',
      configuracion: { conCerrojo: true },
      horizonte: 12,
      fotogramas: [0, 3],
    },
  ],
};
