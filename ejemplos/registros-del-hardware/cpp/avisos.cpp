#include <cstdint>

#define EXTI_PR (*reinterpret_cast<volatile std::uint32_t *>(0x40010414))
#define GPIOC_ODR (*reinterpret_cast<volatile std::uint32_t *>(0x4001100c))

volatile int pulsaciones;

int contar() {
    pulsaciones++;
    int a = GPIOC_ODR = 1u << 8;
    GPIOC_ODR |= 1u << 9;
    pulsaciones = pulsaciones + 1;
    return a;
}

int doble(volatile int x) {
    return 2 * x;
}
