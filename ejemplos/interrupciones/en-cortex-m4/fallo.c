#include <stdint.h>

#define CFSR (*(volatile uint32_t *)0xE000ED28) // por qué ha fallado
#define BFAR (*(volatile uint32_t *)0xE000ED38) // en qué dirección

struct marco { // lo que deja apilado el procesador, de abajo arriba
    uint32_t r0, r1, r2, r3, r12, lr, pc, xpsr;
};

volatile uint32_t motivo, direccion, culpable;

void anotar_fallo(const struct marco *marco) {
    motivo = CFSR;
    direccion = BFAR;
    culpable = marco->pc;
    for (;;) {
    }
}

__attribute__((naked)) void HardFault_Handler(void) {
    __asm__("tst   lr, #4 \n"         // ¿en cuál de las dos pilas está el marco?
            "ite   eq     \n"
            "mrseq r0, msp\n"
            "mrsne r0, psp\n"
            "b     anotar_fallo");
}

static const uintptr_t sensores[3] = {0x40010808, 0x40010C08, 0x60000000};

int main(void) {
    uint32_t suma = 0;
    for (int i = 0; i < 3; i++) {
        suma += *(const volatile uint32_t *)sensores[i];
    }
    return (int)suma;
}
