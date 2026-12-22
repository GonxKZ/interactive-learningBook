#include <stdint.h>

#define SYST_CSR (*(volatile uint32_t *)0xE000E010)
#define SYST_RVR (*(volatile uint32_t *)0xE000E014)
#define ICSR     (*(volatile uint32_t *)0xE000ED04)
#define SHPR3    (*(volatile uint32_t *)0xE000ED20)

// region: tarea
typedef struct {
    uint32_t *cima;                     // dónde se quedó su pila
} Tarea;
// endregion

enum { TAREAS = 2, PALABRAS = 64 };
static _Alignas(8) uint32_t pila[TAREAS][PALABRAS];
Tarea  tareas[TAREAS];
Tarea *actual = tareas;                 // quien tiene el procesador
uint32_t turno;
volatile uint32_t tics, vueltas[TAREAS];

static void tarea_a(void) { for (;;) vueltas[0]++; }
static void tarea_b(void) { for (;;) vueltas[1]++; }

// region: tic
void SysTick_Handler(void) {
    tics++;
    ICSR = 1u << 28;                    // PENDSVSET: que se cambie al salir
}

void elegir(void) {
    turno = (turno + 1) % TAREAS;
    actual = &tareas[turno];
}
// endregion

// region: nacer
static uint32_t *nacer(uint32_t *sitio, void (*funcion)(void), uint32_t marca) {
    uint32_t *cima = sitio + PALABRAS;
    *--cima = 1u << 24;                 // xPSR, con el bit de Thumb
    *--cima = (uint32_t)funcion & ~1u;  // PC: por dónde empieza
    for (int i = 0; i < 6; i++) *--cima = 0;            // LR, R12, R3, R2, R1, R0
    *--cima = 0xFFFFFFFD;               // EXC_RETURN: a modo hilo, con PSP
    for (int r = 11; r >= 4; r--) *--cima = marca + r;  // R11 a R4
    return cima;
}
// endregion

int main(void) {
    tareas[0].cima = nacer(pila[0], tarea_a, 0xAAAA0000);
    tareas[1].cima = nacer(pila[1], tarea_b, 0xBBBB0000);
    SHPR3 = 0xFFFF0000;                 // PendSV y SysTick, las menos urgentes
    SYST_RVR = 999;
    SYST_CSR = 7;                       // en marcha, con interrupción
    __asm volatile("svc 0");            // y que empiece la primera
    for (;;) {}
}
