/** El resolutor de nombres de L con tres variables que se llaman igual. El motor es el del lenguaje. */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { motorDeNombres } from '#dominio/lenguaje-l/index.ts';
import type {
  Acabado,
  AccionDeGuion,
  EstadoDeGuion,
  SucesoDeBusqueda,
  VistaDeNombres,
} from '#dominio/lenguaje-l/index.ts';

type Estado = EstadoDeGuion<VistaDeNombres, SucesoDeBusqueda>;

/** El de las tres `x` del principio del capítulo, escrito en L. Los parámetros no cambian, y por eso está `m`. */
const TRES = `sea x = 1;

fn cuenta(n: Ent) -> Ent {
    sea antes = x;
    sea x = n;
    var m = n;
    si n > 0 {
        sea x = 100;
        m = x;
    }
    devuelve antes + x + m;
}
`;

/** En qué línea se declaró la `x` de la última suma. */
const laDeLaSuma = ({ guion, vista }: Estado): number => {
  const uso = guion.findLast((suceso) => suceso.tipo === 'busca' && suceso.nombre === 'x');
  const simbolo = uso?.tipo === 'busca' ? uso.simbolo : null;
  return (
    vista.cerrados.flatMap(({ simbolos }) => simbolos).find(({ id }) => id === simbolo)?.tramo?.inicio
      .linea ?? 0
  );
};
const LINEAS = [1, 5, 8] as const;
/** Lo que pone en una línea, para decir de cuál se habla sin contar renglones. */
const loDeLa = (linea: number): string => `\`${TRES.split('\n')[linea - 1]?.trim() ?? ''}\``;

export const mesaDelResolutor: Mesa<
  { readonly fuente: string },
  Estado,
  AccionDeGuion,
  SucesoDeBusqueda | Acabado
> = {
  ficha: {
    id: 'ins-resolutor-de-nombres-de-l',
    titulo: 'A qué declaración va cada nombre',
    resumen: 'El resolutor de L recorriendo un programa, con los ámbitos que abre y cada búsqueda que hace.',
    representa: [
      'Es el resolutor de L. Cada recuadro es un ámbito y rodea las líneas en las que valen sus nombres.',
      'Un nombre cuelga de su recuadro desde que se declara, y se busca del recuadro de dentro al de fuera.',
    ],
    omite: [
      'La ranura que se le da a cada variable. Se lee al tocarla, y se usa al generar código.',
      'Las funciones de L que tienen varias versiones, como `texto`. Se buscan en otra tabla.',
    ],
    fuentes: [
      { recurso: '06-2021-nystrom-crafting-interpreters-11-resolving-and-binding', lugar: '§11.1 y §11.3' },
    ],
  },
  motor: motorDeNombres,
  escenarios: [
    {
      id: 'tres-ambitos',
      titulo: 'Tres variables que se llaman `x`',
      invitacion:
        'Lo que ya viene con L está apuntado. Sigue el hilo cada vez que se busca una `x`, y mira en qué recuadro acaba.',
      configuracion: { fuente: TRES },
      // Abrir el ámbito de lo que viene con L, apuntar sus siete nombres y abrir el del programa.
      preparacion: Array.from({ length: 9 }, () => 'paso' as const),
      horizonte: 30,
      // La `x` de la primera línea, la del bloque, cuando el bloque ya se ha cerrado, y el final.
      fotogramas: [4, 13, 17, 22],
      prediccion: {
        pregunta: '¿Cuál de las tres es la `x` que se suma en `antes + x + m`?',
        opciones: [`La de ${loDeLa(LINEAS[0])}`, `La de ${loDeLa(LINEAS[1])}`, `La de ${loDeLa(LINEAS[2])}`],
        segun: 'esta-historia',
        correcta: ([{ estado }]) => LINEAS.findIndex((linea) => linea === laDeLaSuma(estado)),
        explicacion: ([{ estado }]) =>
          `La de ${loDeLa(laDeLaSuma(estado))}. La del \`si\` está más cerca, pero su recuadro ya se ha cerrado. La primera está más afuera, y se encuentra antes la de la función.`,
      },
    },
  ],
};

export default registrar(mesaDelResolutor);
