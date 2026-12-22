#include <stdint.h>

volatile uint32_t total;

void SysTick_Handler(void) {
    total = total + 1;
}

int main(void) {
    total = total + 1;
}
