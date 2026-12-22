#include <stdint.h>

extern uint32_t _estack, _sbss, _ebss;
int main(void);

void Reset_Handler(void) {
    for (volatile uint32_t *p = &_sbss; p < &_ebss; p++) {
        *p = 0;
    }
    main();
    for (;;) {
    }
}

// Si el programa no define uno de estos, se queda con el que no hace nada.
__attribute__((weak)) void HardFault_Handler(void) {}
__attribute__((weak)) void SysTick_Handler(void) {}
__attribute__((weak)) void EXTI0_IRQHandler(void) {}
__attribute__((weak)) void USART1_IRQHandler(void) {}

typedef void (*manejador)(void);
__attribute__((section(".isr_vector"), used)) const manejador vectores[16 + 38] = {
    [0] = (manejador)&_estack,
    [1] = Reset_Handler,
    [3] = HardFault_Handler,
    [15] = SysTick_Handler,
    [16 + 6] = EXTI0_IRQHandler,
    [16 + 37] = USART1_IRQHandler,
};
