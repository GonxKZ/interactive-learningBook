/** El comprobador de tipos de L con una suma que mezcla un entero y un real. El motor es el del lenguaje. */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { motorDeTipos } from '#dominio/lenguaje-l/index.ts';
import type {
  Acabado,
  AccionDeGuion,
  EstadoDeGuion,
  JuicioEscrito,
  SucesoDeComprobacion,
  VistaDeTipos,
} from '#dominio/lenguaje-l/index.ts';

type Estado = EstadoDeGuion<VistaDeTipos, SucesoDeComprobacion>;

const FACTURA = `fn factura(precio: Num, dias: Ent) -> Num {
    sea doble = 2 * dias;
    devuelve precio * (doble + 0.5);
}
`;

/** El primer juicio que no se sostiene. Los de más afuera fallan por su culpa. */
const elPrimeroQueFalla = ({ vista }: Estado): JuicioEscrito | undefined =>
  vista.juicios.find(({ seSostiene }) => !seSostiene);
/** Los nombres que se apuntan antes de entrar en el programa, que son los que ya trae L. */
export const cuantosTraeL = (guion: readonly SucesoDeComprobacion[]): number =>
  Math.max(
    0,
    guion.findIndex(({ tipo }) => tipo !== 'apunta'),
  );

const TROZOS = ['2 * dias', '(doble + 0.5)', 'precio * (doble + 0.5)'] as const;

export const mesaDelComprobador: Mesa<
  { readonly fuente: string },
  Estado,
  AccionDeGuion,
  SucesoDeComprobacion | Acabado
> = {
  ficha: {
    id: 'ins-comprobador-de-tipos-de-l',
    titulo: 'Un tipo se apoya en otros',
    resumen:
      'El comprobador de L juzgando un programa trozo a trozo, con la regla y las premisas de cada juicio.',
    representa: [
      'Es el comprobador de L. Cada ladrillo es un trozo del programa con su tipo, y se apoya en los de los trozos que lleva dentro.',
      'Si una premisa no se cumple, el ladrillo no se sostiene, y tampoco los que se apoyen en él. El de la función se pone de todos modos, porque su tipo está escrito en la cabecera.',
    ],
    omite: [
      'Los nombres. Cuando empieza el comprobador, el resolutor ya ha dicho de qué declaración es cada uno.',
      'Las reglas en las que no se ha entrado. L tiene más de las que salen en este programa.',
    ],
    fuentes: [{ recurso: '06-2012-stanford-cs143-18-semantic-analysis', lugar: 'pág. 7 a 9' }],
  },
  motor: motorDeTipos,
  escenarios: [
    {
      id: 'entero-mas-real',
      titulo: 'Un entero más un real',
      invitacion:
        'Cada forma es un tipo. Mira en qué ladrillo no encajan las dos de abajo, y arréglalo con `num( )`.',
      configuracion: { fuente: FACTURA },
      // Apuntar los nombres que ya vienen con L.
      preparacion: Array.from(
        { length: cuantosTraeL(motorDeTipos.iniciar({ fuente: FACTURA }).guion) },
        () => 'paso' as const,
      ),
      horizonte: 40,
      fotogramas: [3, 11, 22, 27],
      prediccion: {
        pregunta: '¿Cuál es el primer trozo que se queda sin tipo?',
        opciones: ['`2 * dias`', '`(doble + 0.5)`', '`precio * (doble + 0.5)`'],
        segun: 'esta-historia',
        correcta: ([{ estado }]) => TROZOS.findIndex((trozo) => trozo === elPrimeroQueFalla(estado)?.trozo),
        explicacion: ([{ estado }]) => {
          const fallan = estado.vista.juicios.filter(({ seSostiene }) => !seSostiene).length;
          return `\`${elPrimeroQueFalla(estado)?.trozo ?? ''}\`. \`doble\` se declaró con \`2 * dias\`, que es \`Ent\`, y \`0.5\` es \`Num\`. No se sostienen ${fallan} juicios, pero los otros dos están bien escritos. Fallan porque se apoyan en este.`;
        },
      },
    },
  ],
};

export default registrar(mesaDelComprobador);
