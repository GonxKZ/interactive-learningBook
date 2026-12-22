#include <stdint.h>

extern uint32_t _estack;
int main(void);

void Reset_Handler(void) {
    main();
    for (;;) {
    }
}

typedef void (*manejador)(void);
__attribute__((section(".isr_vector"), used)) const manejador vectores[2] = {
    (manejador)&_estack,
    Reset_Handler,
};
