import { definirMito } from '#dominio/mitos/mito.ts';

const GUIA = '17-2026-nvidia-cuda-programming-guide-13-5';

export default definirMito({
  id: 21,
  creencia: 'Con la memoria unificada ya no hay que llevar los datos a la GPU.',
  porQueConvence:
    'En el programa no queda ni una copia. Hay un puntero, lo usan la CPU y el kernel, y el resultado sale bien a la primera.',
  reto: {
    situacion:
      'Este programa pide 64 MiB con `cudaMallocManaged`, los llena en la CPU, lanza un kernel que los dobla y los suma otra vez en la CPU. No llama a `cudaMemcpy` en ningún momento. Lo ejecutamos con Nsight Systems, que apunta todo lo que cruza el bus.',
    pregunta: '¿Cuánto habrá cruzado?',
    opciones: [
      {
        texto: 'Nada, porque el programa no copia',
        razonamiento:
          'El programa no lo pide, pero las dos memorias siguen separadas por el bus. Si el kernel ha leído los datos, por algún sitio han tenido que llegar.',
        ocurriria: { clase: 'exito', salida: { patron: '^suben +0 MiB' } },
      },
      {
        texto: '64 MiB para subir y nada para bajar',
        razonamiento:
          'Sería así si las páginas se quedaran también en la CPU. Cuando una se va a la GPU, en la CPU deja de estar, y la suma del final la tiene que traer de vuelta.',
        ocurriria: { clase: 'exito', salida: { patron: '^suben +64 MiB[^]*^bajan +0 MiB' } },
      },
      {
        texto: '64 MiB de ida y otros 64 de vuelta',
        razonamiento: 'Es lo mismo que cruzaría con dos llamadas a `cudaMemcpy`.',
        ocurriria: { clase: 'exito', salida: { patron: '^suben +64 MiB[^]*^bajan +64 MiB' } },
      },
    ],
  },
  contraejemplo: {
    ejemplo: 'memoria-unificada/migraciones',
    paso: 'contar',
    archivo: 'ida-y-vuelta.cu',
  },
  queHaPasado:
    'Han cruzado los 64 MiB dos veces, igual que copiando a mano. Con dos copias habrían sido dos viajes. Aquí han sido unos dos mil para subir y 384 para bajar, cada uno porque alguien ha tocado una página que no tenía o porque el controlador ha querido adelantarse.',
  verdad:
    'La [[memoria-gestionada|memoria unificada]] quita las copias del programa. Los datos cruzan el bus igual, cuando alguien los toca.',
  dondeSeRompe:
    'En que dos memorias con las mismas direcciones siguen siendo dos memorias. Solo deja de haber viaje cuando la CPU y la GPU comparten la RAM de verdad.',
  citas: [
    { recurso: GUIA, lugar: '§2.6.2.2' },
    { recurso: GUIA, lugar: '§4.1.1.2.1.2' },
    { recurso: '17-2026-nvidia-nsight-systems-guide', lugar: '§Unified Memory Transfer Trace' },
  ],
});
