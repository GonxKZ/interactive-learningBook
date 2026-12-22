#include <stdint.h>

volatile uint32_t total;

void SysTick_Handler(void) {
    total = total + 1;
}

int main(void) {
    uint32_t antes;
    __asm__ volatile("mrs %0, primask" : "=r"(antes));       // 1. cómo estaba
    __asm__ volatile("cpsid i" : : : "memory");              // 2. nadie entra
    total = total + 1;                                       // 3. lo que no se puede partir
    __asm__ volatile("msr primask, %0" : : "r"(antes) : "memory"); // 4. como estaba
}
