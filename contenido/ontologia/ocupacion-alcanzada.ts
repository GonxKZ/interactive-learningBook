import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'ocupacion-alcanzada',
  nombre: 'ocupación alcanzada',
  ingles: 'achieved occupancy',
  variantes: ['achieved occupancy'],
  necesidad:
    'Que quepan 48 warps no asegura que los haya. Cuando un kernel deja SM vacíos hace falta un número que lo enseñe.',
  definicion:
    'La [[ocupacion]] media mientras dura el kernel, contando los warps que de verdad ha habido dentro de los SM en cada momento.',
  frontera:
    'Cuenta los warps que están dentro, aunque estén esperando. No dice si los planificadores tenían algo que empezar.',
  falsosAmigos: [
    {
      palabra: 'achieved',
      idioma: 'en',
      aclaracion:
        'No es una meta que se haya cumplido. En un perfilador, *achieved* acompaña a lo medido, y *theoretical* a lo calculado.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'ocupacion',
      vinculo: 'es-un',
      explicacion: 'Es la ocupación medida, de media en todo el kernel.',
    },
    {
      termino: 'onda-de-bloques',
      vinculo: 'presupone',
      explicacion: 'Una última onda casi vacía es lo que más la baja.',
    },
  ],
  citas: [{ recurso: '17-2026-nvidia-nsight-kernel-profiling-guide', lugar: '§2.2, tabla 1' }],
});
