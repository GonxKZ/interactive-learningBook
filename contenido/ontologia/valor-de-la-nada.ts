import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'valor-de-la-nada',
  nombre: 'valor de la nada',
  ingles: 'out-of-thin-air value',
  variantes: ['valores de la nada', 'out of thin air', 'out-of-thin-air'],
  necesidad:
    'Dos hilos se copian el uno al otro. Con las reglas en la mano, si los dos leyeran un 42 las cuentas cuadrarían, y nadie ha escrito nunca un 42.',
  definicion:
    'Valor que solo se sostiene en sí mismo. Un hilo lo escribe porque lo ha leído del otro, y el otro lo ha escrito porque lo ha leído del primero.',
  frontera:
    'Ninguna máquina los produce. Son un agujero de las reglas de C++ y de Rust, que nadie ha sabido tapar sin prohibir también cosas que sí ocurren.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'relaxed',
      vinculo: 'presupone',
      explicacion: 'Solo caben con él, porque es el único que no pone ninguna flecha entre los dos.',
    },
  ],
  citas: [
    { recurso: '07-spec-2026-wg21-cpp26-n5050', lugar: '§32.5.4, párr. 8' },
    { recurso: '10-2023-bos-memory-ordering', lugar: '«Out-of-Thin-Air Values»' },
  ],
});
