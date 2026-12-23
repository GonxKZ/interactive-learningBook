import type { FichaDeMesa } from '#dominio/laboratorios/nucleo/motor.ts';

export const ficha: FichaDeMesa = {
  id: 'ins-etiquetas-de-memoria',
  titulo: 'Etiquetas en la memoria y en el puntero',
  resumen:
    'Se piden bloques, se liberan y se usan sus punteros, dentro y fuera de su sitio. Cada grano de 16 bytes lleva una etiqueta de cuatro bits, cada puntero lleva otra, y en cada uso se comparan.',
  representa: [
    'Que un bloque ocupa granos enteros, y todos sus granos llevan la misma etiqueta.',
    'Que `malloc` saca la etiqueta al azar y la apunta en los dos sitios, y que al liberar la memoria cambia y el puntero no.',
    'Que quien reutiliza un sitio se queda con la etiqueta que dejó `free`.',
    'Dos maneras de sacarla: una cualquiera, o una distinta de la que había y de las de los lados.',
  ],
  omite: [
    'Es un modelo. El ordenador en el que se ha escrito este libro no tiene etiquetas de memoria.',
    'Con el primer aviso, un programa de verdad puede morir. Aquí sigue, para poder contarlos.',
    'El asignador coge el primer hueco en el que cabe el bloque. Los de verdad reparten de maneras más complicadas.',
    'Se reparten las 16 etiquetas. Un sistema puede reservar alguna para otra cosa, y entonces quedan menos.',
  ],
  fuentes: [
    { recurso: '04-especificacion-2019-arm-mte-wp', lugar: 'págs. 3 a 5' },
    { recurso: '04-paper-2018-serebryany-mte-2018', lugar: 'págs. 3 y 4' },
  ],
};
