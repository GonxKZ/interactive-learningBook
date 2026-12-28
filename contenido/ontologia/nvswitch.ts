import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'nvswitch',
  nombre: 'NVSwitch',
  ingles: 'NVSwitch',
  variantes: [],
  necesidad:
    'Una GPU tiene un número fijo de enlaces. Si los reparte entre siete vecinas, a cada una le toca una parte pequeña.',
  definicion:
    'Conmutador de NVIDIA al que van a parar los enlaces [[nvlink|NVLink]] de todas las GPU de una máquina. Cada una puede hablar con cualquier otra con todos sus enlaces a la vez.',
  frontera:
    'Lo llevan las máquinas de centro de datos con muchas GPU. Dos tarjetas también se pueden unir directamente, sin conmutador.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [{ termino: 'nvlink', vinculo: 'presupone', explicacion: 'Es lo que se enchufa en él.' }],
  citas: [
    { recurso: '17-2020-nvidia-ampere-a100-whitepaper', lugar: 'pág. 70' },
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§3.4.2.2' },
  ],
});
