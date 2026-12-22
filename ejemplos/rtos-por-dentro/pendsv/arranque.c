#include <stdint.h>

extern uint32_t _estack, _sidata, _sdata, _edata, _sbss, _ebss;
int main(void);
void SVC_Handler(void), PendSV_Handler(void), SysTick_Handler(void);

void Reset_Handler(void) {
    uint32_t *origen = &_sidata;
    for (uint32_t *d = &_sdata; d < &_edata; d++) *d = *origen++;
    for (uint32_t *b = &_sbss; b < &_ebss; b++) *b = 0;
    main();
    for (;;) {}
}

typedef void (*Vector)(void);
__attribute__((section(".isr_vector"), used)) const Vector vectores[16] = {
    (Vector)&_estack, Reset_Handler,
    [11] = SVC_Handler, [14] = PendSV_Handler, [15] = SysTick_Handler};
