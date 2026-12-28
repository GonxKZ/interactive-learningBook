/** El analizador léxico de L con los programas de su capítulo. El motor es el del lenguaje. */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { motorLexico } from '#dominio/lenguaje-l/index.ts';
import type { EstadoLexico, SucesoLexico } from '#dominio/lenguaje-l/index.ts';

export interface Configuracion {
  readonly fuente: string;
}

/** `suelo.l`, el del capítulo. */
export const SUELO = `estructura Particula { id: Ent, x: Num, y: Num, vx: Num, vy: Num }

# rebota contra el suelo y pierde un poco
regla suelo(p: Particula, dt: Num) -> Particula {
    si p.y < 0.0 y p.vy < 0.0 {
        devuelve p con { y: 0.0, vy: -0.9 * p.vy };
    }
    devuelve p;
}
`;

/** `pegadas.l`, el del capítulo. */
export const PEGADAS = 'si sino sinónimo siesta 1..5 1.5 a->b a-->b a<=b a<-b';

export const mesaDelLexico: Mesa<Configuracion, EstadoLexico, 'paso', SucesoLexico> = {
  ficha: {
    id: 'ins-lexer-de-l',
    titulo: 'Cortar un programa en fichas',
    resumen:
      'El analizador léxico de L, ficha a ficha. En cada sitio se prueban las siete reglas, y se ve hasta dónde llega cada una y cuál gana.',
    representa: [
      'Es el analizador léxico con el que se ejecuta L en todo el libro. Las fichas son las que recibe la etapa siguiente.',
      'Gana la regla que cubre más letras. Si dos cubren las mismas, la que está antes en la lista, que va numerada.',
      'Una regla puede leer más letras de las que cubre, por si detrás viene algo que le sirva. Esas llevan una raya discontinua, y al acabar se devuelven.',
    ],
    omite: [
      'El autómata de cada regla. Aquí se ve hasta dónde lee y qué trozo cubre.',
      'Que los símbolos son muchos. Van en una sola regla, que da siempre el más largo.',
    ],
    fuentes: [
      { recurso: '06-2021-nystrom-crafting-interpreters-04-scanning', lugar: '§4.7' },
      { recurso: '06-2014-cmu-15411-pfenning-07-lexical-analysis', lugar: 'p. L7.3' },
    ],
  },
  motor: motorLexico,
  escenarios: [
    {
      id: 'la-regla-suelo',
      titulo: 'La regla `suelo`',
      invitacion:
        'La primera línea ya está cortada. Lo que viene es un comentario, que no da ninguna ficha, y detrás una palabra reservada y un nombre.',
      configuracion: { fuente: SUELO },
      // Las veintitrés fichas de la estructura.
      preparacion: Array.from({ length: 23 }, () => 'paso' as const),
      horizonte: 60,
      fotogramas: [0, 1, 2, 12, 20, 21],
    },
    {
      id: 'fichas-pegadas',
      titulo: 'Sin espacios en medio',
      invitacion:
        'En cada corte se ve lo que cubre cada regla, con una raya entera, y las letras que lee y devuelve, con una discontinua. Cambia el texto y escribe lo que quieras, con espacios y sin ellos.',
      configuracion: { fuente: PEGADAS },
      horizonte: 60,
      fotogramas: [0, 1, 3, 6, 8, 14],
    },
  ],
};

export default registrar(mesaDelLexico);
