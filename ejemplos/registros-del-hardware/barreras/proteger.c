#include <stdint.h>

#define MPU_CTRL (*(volatile uint32_t *)0xe000ed94)

void encender_la_mpu(void) {
    MPU_CTRL = 1;
    __asm__ volatile("dsb" : : : "memory");
    __asm__ volatile("isb" : : : "memory");
}
