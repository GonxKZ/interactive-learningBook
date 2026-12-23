#include <stdint.h>

// region: puertos
static void escribir(uint16_t puerto, uint32_t dato) {
    __asm__ volatile("outl %0, %1" : : "a"(dato), "d"(puerto));
}
static uint32_t leer(uint16_t puerto) {
    uint32_t dato;
    __asm__ volatile("inl %1, %0" : "=a"(dato) : "d"(puerto));
    return dato;
}
static void dormir(void) { __asm__ volatile("hlt" : : : "memory"); }
// endregion

enum { PRIMERA = 1024, PAGINAS = 16384 }; // de 4 KiB: hasta 64 MiB
enum { LIBRE, DE_UN_PROGRAMA, DEL_GLOBO };
static unsigned char estado[PAGINAS]; // la lista de páginas del invitado

static volatile uint8_t *pagina(uint64_t cual) {
    return (volatile uint8_t *)(cual * 4096);
}

// region: invitado
__attribute__((section(".text.inicio"))) void inicio(void) {
    for (int i = PRIMERA; i < PRIMERA + 12288; i++) { // 48 MiB
        estado[i] = DE_UN_PROGRAMA;
        *pagina(i) = 1;
    }
    dormir();

    for (int i = PRIMERA; i < PRIMERA + 10240; i++) // y acaba con 40 MiB
        estado[i] = LIBRE;
    dormir();

    // El controlador del globo: pregunta cuánto y elige él qué páginas.
    uint32_t quiere = leer(0x90);
    for (int i = PRIMERA; i < PAGINAS && quiere > 0; i++) {
        if (estado[i] != LIBRE) continue;
        estado[i] = DEL_GLOBO;
        escribir(0x91, i);
        quiere -= 1;
    }
    dormir();

    // Y esto no debería hacerlo nunca: usar una página del globo.
    escribir(0x92, *pagina(PRIMERA));
    dormir();
}
// endregion
