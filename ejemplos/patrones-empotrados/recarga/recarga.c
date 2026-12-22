#include <stdint.h>

extern uint32_t          CORRIENTE;
extern volatile uint32_t WATCHDOG;

void sin_volatile(void) { CORRIENTE = CORRIENTE; }
void con_volatile(void) { WATCHDOG = WATCHDOG; }
