import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { escenarios } from './escenas.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

export const mesaDeLaMemoriaFragmentada: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-memoria-fisica-fragmentada',
    titulo: 'Buscar sitio para una página enorme',
    resumen:
      'Una memoria física con huecos, un proceso que va tocando páginas y tres maneras de darle marcos.',
    representa: [
      'Una página enorme necesita un bloque entero de marcos libres, seguidos y que empiece en un múltiplo de su tamaño.',
      'Con la enorme en el primer toque, un fallo trae el bloque entero, y si no hay ninguno llega una página pequeña.',
      'Con reserva, cada página va al marco que le toca dentro de un bloque apartado, y al llenarse se juntan sin copiar. Si falta memoria, se rompe la reserva que lleva más tiempo sin crecer, y si el proceso suelta todo lo que había en ella, se deshace.',
      'Una página pequeña sale del hueco más pequeño que haya, para no romper un bloque entero mientras quede otro empezado. Es lo que hace el sistema buddy de Linux.',
      'La compactación lleva las páginas que se pueden mover desde el principio de la memoria a los huecos del final.',
      'La memoria del sistema operativo no se mueve.',
    ],
    omite: [
      'Los bloques son de 16 marcos para que se vean. En x86-64, con páginas de 2 MiB, son de 512, y basta una página en medio para estropear 32 veces más memoria que aquí.',
      'Linux separa de antemano los bloques con páginas que se mueven de los que tienen páginas que no, y se salta algunos al compactar.',
      'Entre dos huecos del mismo tamaño se da aquí el primero de la fila. Linux tiene una lista de huecos por cada tamaño y toma el que toque en ella.',
      'Al soltar una parte de una página enorme, Linux deja el marco en su sitio y apunta la página en una lista para partirla cuando falte memoria. Aquí se libera en el acto.',
      'Una región que suelta todas sus páginas vuelve a estar como al principio, y su siguiente toque puede traer otra vez una enorme.',
      'Navarro y sus compañeros promueven también por tamaños intermedios. Aquí solo hay dos tamaños.',
      'No hay memoria de archivos ni espacio de intercambio, que son lo primero que Linux recupera cuando falta sitio.',
    ],
    fuentes: [
      { recurso: '03-paper-2002-navarro-superpages-2002', lugar: '§2.3, §4.1, §4.3 y §4.5' },
      { recurso: '03-especificacion-2025-linux-mm-concepts', lugar: '«Compaction»' },
      { recurso: '03-especificacion-2025-linux-proc', lugar: '«pagetypeinfo»' },
      {
        recurso: '03-especificacion-2025-kdoc-admin_mm_transhuge',
        lugar: '«Objective», «Global THP controls» y «Monitoring usage», thp_split_pmd y split_deferred',
      },
    ],
  },
  motor,
  escenarios,
};

export default registrar(mesaDeLaMemoriaFragmentada);
