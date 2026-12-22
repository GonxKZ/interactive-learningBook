#include <stdint.h>

// Dónde empieza el PLIC lo decide quien fabrica el chip. Lo pone el enlazador.
extern volatile uint32_t PLIC[];
#define RECLAMAR PLIC[0x200004 / 4] // del contexto 0; el mismo registro sirve para completar

void atender_fuente(uint32_t fuente);

void al_llegar_una_externa(void) {
    uint32_t fuente = RECLAMAR; // «¿quién ha sido?»
    if (fuente != 0) {
        atender_fuente(fuente);
        RECLAMAR = fuente; // «ya está, puede volver a avisar»
    }
}
