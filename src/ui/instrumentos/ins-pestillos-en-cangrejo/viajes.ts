/** Lo que se mueve: las claves que se van a la página nueva, el aviso a la de arriba y lo que lee el que busca. */
import type { Suceso } from '#dominio/instrumentos/ins-pestillos-en-cangrejo/hilos.ts';
import { idDeHilo, idDePagina } from '#dominio/instrumentos/ins-pestillos-en-cangrejo/piezas.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';

export const viajes = ({ sucesos }: { readonly sucesos: readonly Suceso[] }): readonly Viaje[] =>
  sucesos.flatMap((suceso): readonly Viaje[] => {
    const hilo = idDeHilo(suceso.hilo);
    switch (suceso.tipo) {
      case 'coge':
        return [
          { desde: hilo, hacia: idDePagina(suceso.pagina), que: suceso.modo === 'leer' ? 'lee' : 'para mí' },
        ];
      case 'mira':
        return [{ desde: idDePagina(suceso.pagina), hacia: hilo, que: `por la ${suceso.hijo}` }];
      case 'lee':
        return [{ desde: idDePagina(suceso.pagina), hacia: hilo, que: suceso.esta ? 'está' : 'no está' }];
      case 'pasa':
        return [{ desde: idDePagina(suceso.pagina), hacia: idDePagina(suceso.derecha), que: 'sigue' }];
      case 'mete':
        return [{ desde: hilo, hacia: idDePagina(suceso.pagina), que: String(suceso.clave) }];
      case 'crea':
        return [{ desde: idDePagina(suceso.pagina), hacia: idDePagina(suceso.nueva), que: 'la mitad' }];
      case 'avisa':
        return [
          { desde: idDePagina(suceso.nueva), hacia: idDePagina(suceso.pagina), que: String(suceso.separa) },
        ];
      case 'suelta':
      case 'recorta':
      case 'otra-vez':
      case 'espera':
      case 'no-procede':
        return [];
    }
  });
