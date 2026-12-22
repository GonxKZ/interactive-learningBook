/** Lo que se puede señalar en la mesa y cómo está cada cosa en un instante. */
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { PAGINAS, QUIENES, sucias } from './archivo.ts';
import type { Acceso, Entrada, Estado, Quien } from './archivo.ts';
import { NOMBRES } from './textos.ts';

export const PRIMER_NIVEL = ['proceso-a', 'proceso-b', 'cache', 'disco', 'cuentas'] as const;

const NUMEROS: readonly number[] = Array.from({ length: PAGINAS }, (_, numero) => numero);
const PARTES_NUMERADAS = ['entrada', 'copia'] as const;

/** Todas las piezas que pueden llegar a existir. */
export const TODAS: readonly string[] = [
  ...PRIMER_NIVEL,
  ...NUMEROS.flatMap((numero) => [`cache/pagina-${numero}`, `disco/pagina-${numero}`]),
  ...QUIENES.flatMap((quien) => [
    `proceso-${quien}/bufer`,
    ...PARTES_NUMERADAS.flatMap((parte) => NUMEROS.map((numero) => `proceso-${quien}/${parte}-${numero}`)),
  ]),
];

const paginas = (cuantas: number): string => (cuantas === 1 ? '1 página' : `${cuantas} páginas`);
const veces = (cuantas: number): string => (cuantas === 1 ? '1 vez' : `${cuantas} veces`);

const COMO_LLEGA: Readonly<Record<Acceso, string>> = {
  read: 'usa `read` y `write`',
  compartida: 'proyección compartida',
  privada: 'proyección privada',
};

const QUE_ES: Readonly<Record<Acceso, string>> = {
  read: 'Pide cada página con una llamada, y lo que recibe es una copia en su propia memoria.',
  compartida:
    'Ha proyectado el archivo con `MAP_SHARED`. Lo que escribe cambia la página de la caché, que es la de todos.',
  privada:
    'Ha proyectado el archivo con `MAP_PRIVATE`. En cuanto escribe en una página, tiene una copia para él solo.',
};

function examinarProceso({ procesos, luz }: Estado, quien: Quien): PiezaViva {
  const { acceso, vivo, tabla } = procesos[quien];
  const base = { id: `proceso-${quien}`, padre: null, nombre: `Proceso ${NOMBRES[quien]}`, relaciones: [] };
  if (!vivo) {
    return {
      ...base,
      valor: luz ? 'ha terminado' : 'se ha apagado',
      explicacion: 'Ya no tiene memoria, ni tabla, ni copias. Lo que había en la caché no era suyo.',
      partes: [],
    };
  }
  const copias = tabla.flatMap((entrada, numero) =>
    entrada?.lleva === 'copia' ? [`proceso-${quien}/copia-${numero}`] : [],
  );
  return {
    ...base,
    valor: COMO_LLEGA[acceso],
    explicacion: QUE_ES[acceso],
    partes:
      acceso === 'read'
        ? [`proceso-${quien}/bufer`]
        : [...NUMEROS.map((numero) => `proceso-${quien}/entrada-${numero}`), ...copias],
  };
}

function examinarBufer({ procesos }: Estado, quien: Quien): PiezaViva | null {
  const { acceso, vivo, bufer } = procesos[quien];
  if (acceso !== 'read' || !vivo) return null;
  const leidas = bufer.flatMap((valor, numero) =>
    valor === null ? [] : [`\`${valor}\` de la página ${numero}`],
  );
  return {
    id: `proceso-${quien}/bufer`,
    padre: `proceso-${quien}`,
    nombre: `Lo que ha leído ${NOMBRES[quien]}`,
    valor: leidas.length === 0 ? 'nada todavía' : leidas.join(', '),
    explicacion:
      'Es memoria del programa. `read` copia aquí lo que hay en la caché, y si la caché cambia después, esto no se entera.',
    partes: [],
    relaciones: [],
  };
}

const dondeLleva = (entrada: Entrada | null): string => {
  if (entrada === null) return 'vacía';
  if (entrada.lleva === 'copia') return 'a su copia, para leer y escribir';
  return entrada.escribe ? 'a la caché, para leer y escribir' : 'a la caché, solo para leer';
};

const queSignifica = (entrada: Entrada | null): string => {
  if (entrada === null)
    return 'Todavía no lleva a ningún sitio. La primera vez que el proceso toca esta página hay un fallo, y el sistema la rellena.';
  if (entrada.lleva === 'copia')
    return 'Lleva a una copia que es solo de este proceso. Lee y escribe en ella sin que intervenga nadie.';
  return entrada.escribe
    ? 'El sistema ya ha apuntado esta página como sucia, así que las escrituras van directas a la caché.'
    : 'Las lecturas van directas a la caché. Una escritura provoca un fallo, y así se entera el sistema.';
};

function examinarEntrada({ procesos }: Estado, quien: Quien, numero: number): PiezaViva | null {
  const { acceso, vivo, tabla } = procesos[quien];
  if (acceso === 'read' || !vivo) return null;
  const entrada = tabla[numero] ?? null;
  const hacia = entrada?.lleva === 'copia' ? `proceso-${quien}/copia-${numero}` : `cache/pagina-${numero}`;
  return {
    id: `proceso-${quien}/entrada-${numero}`,
    padre: `proceso-${quien}`,
    nombre: `Entrada ${numero} de la tabla de ${NOMBRES[quien]}`,
    valor: dondeLleva(entrada),
    explicacion: queSignifica(entrada),
    partes: [],
    relaciones:
      entrada === null
        ? []
        : [
            {
              tipo: 'apunta',
              hacia,
              explicacion: `Una dirección de la página ${numero} acaba en ese marco.`,
            },
          ],
  };
}

function examinarCopia({ procesos }: Estado, quien: Quien, numero: number): PiezaViva | null {
  const entrada = procesos[quien].tabla[numero] ?? null;
  if (entrada?.lleva !== 'copia') return null;
  return {
    id: `proceso-${quien}/copia-${numero}`,
    padre: `proceso-${quien}`,
    nombre: `Copia de ${NOMBRES[quien]} de la página ${numero}`,
    valor: `\`${entrada.valor}\``,
    explicacion:
      'Un marco que solo usa este proceso. No va al archivo, y desaparece cuando el proceso acaba.',
    partes: [],
    relaciones: [],
  };
}

function examinarCache(estado: Estado): PiezaViva {
  const presentes = NUMEROS.filter((numero) => (estado.cache[numero] ?? null) !== null);
  const porEscribir = sucias(estado).length;
  const cuantasSucias =
    porEscribir === 0 ? '' : `, ${porEscribir === 1 ? '1 sucia' : `${porEscribir} sucias`}`;
  return {
    id: 'cache',
    padre: null,
    nombre: 'Caché de páginas',
    valor: presentes.length === 0 ? 'vacía' : `${paginas(presentes.length)}${cuantasSucias}`,
    explicacion:
      'Los marcos en los que el sistema guarda las páginas del archivo que ya se han usado. No son de ningún proceso.',
    partes: presentes.map((numero) => `cache/pagina-${numero}`),
    relaciones: [],
  };
}

function examinarPaginaEnCache({ cache }: Estado, numero: number): PiezaViva | null {
  const pagina = cache[numero] ?? null;
  if (pagina === null) return null;
  return {
    id: `cache/pagina-${numero}`,
    padre: 'cache',
    nombre: `Página ${numero} en la caché`,
    valor: `\`${pagina.valor}\`, ${pagina.sucia ? 'sucia' : 'limpia'}`,
    explicacion: pagina.sucia
      ? 'El sistema la tiene apuntada para llevarla al disco. Lo que se haya escrito en ella se pierde si se va la luz.'
      : 'Es igual que la del disco. Tirarla solo cuesta volver a leerla.',
    partes: [],
    relaciones: pagina.sucia
      ? []
      : [
          {
            tipo: 'copia',
            hacia: `disco/pagina-${numero}`,
            explicacion: 'Guarda lo mismo que hay en el disco.',
          },
        ],
  };
}

const examinarDisco = ({ cuentas }: Estado): PiezaViva => ({
  id: 'disco',
  padre: null,
  nombre: 'Disco',
  valor: `ha leído ${veces(cuentas.lecturas)} y ha escrito ${veces(cuentas.escrituras)}`,
  explicacion: 'Lo único que sigue aquí cuando se va la luz. Trabaja con páginas enteras.',
  partes: NUMEROS.map((numero) => `disco/pagina-${numero}`),
  relaciones: [],
});

const examinarPaginaEnDisco = ({ disco }: Estado, numero: number): PiezaViva => ({
  id: `disco/pagina-${numero}`,
  padre: 'disco',
  nombre: `Página ${numero} en el disco`,
  valor: `\`${disco[numero] ?? ''}\``,
  explicacion: 'Lo que quedaría del archivo en esta página si se apagara ahora la máquina.',
  partes: [],
  relaciones: [],
});

const examinarCuentas = ({ cuentas }: Estado): PiezaViva => ({
  id: 'cuentas',
  padre: null,
  nombre: 'Cuentas',
  valor: cuentas.fallos === 1 ? '1 fallo de página' : `${cuentas.fallos} fallos de página`,
  explicacion:
    'Cuántas páginas ha movido el disco y cuántas veces ha entrado el sistema operativo por un fallo de página.',
  cifras: [
    { nombre: 'Páginas leídas del disco', valor: String(cuentas.lecturas), categoria: 'ilustracion' },
    { nombre: 'Páginas escritas en el disco', valor: String(cuentas.escrituras), categoria: 'ilustracion' },
    { nombre: 'Fallos de página', valor: String(cuentas.fallos), categoria: 'ilustracion' },
  ],
  partes: [],
  relaciones: [],
});

export function examinar(estado: Estado, id: string): PiezaViva | null {
  if (id === 'cache') return examinarCache(estado);
  if (id === 'disco') return examinarDisco(estado);
  if (id === 'cuentas') return examinarCuentas(estado);
  const suelta = /^(cache|disco)\/pagina-([0-3])$/u.exec(id);
  if (suelta !== null) {
    const numero = Number(suelta[2]);
    return suelta[1] === 'cache'
      ? examinarPaginaEnCache(estado, numero)
      : examinarPaginaEnDisco(estado, numero);
  }
  const quien = QUIENES.find((uno) => id === `proceso-${uno}` || id.startsWith(`proceso-${uno}/`));
  if (quien === undefined) return null;
  const parte = id.slice(`proceso-${quien}`.length);
  if (parte === '') return examinarProceso(estado, quien);
  if (parte === '/bufer') return examinarBufer(estado, quien);
  const numerada = /^\/(entrada|copia)-([0-3])$/u.exec(parte);
  if (numerada === null) return null;
  const numero = Number(numerada[2]);
  return numerada[1] === 'entrada'
    ? examinarEntrada(estado, quien, numero)
    : examinarCopia(estado, quien, numero);
}
