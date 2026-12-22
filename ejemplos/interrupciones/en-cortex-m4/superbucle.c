#include "registros.h"
#include <stdbool.h>

// region: manejadores
#define SITIOS 8

static volatile bool pulsado;         // lo pone el botón y lo quita el bucle
static volatile uint32_t tics;        // solo lo escribe el reloj
static volatile uint8_t cola[SITIOS]; // letras que han llegado y nadie ha mirado
static volatile uint32_t entra, sale; // cada uno lo escribe uno solo
volatile uint32_t perdidas;
static volatile uint8_t pantalla[256];

void SysTick_Handler(void) {
    tics = tics + 1;
}

void EXTI0_IRQHandler(void) {
    EXTI_PR = 1u << 0; // visto: que no vuelva a avisar de lo mismo
    pulsado = true;
}

void USART1_IRQHandler(void) {
    uint8_t letra = (uint8_t)USART1_DR; // leerla ya quita el aviso
    uint32_t siguiente = (entra + 1) % SITIOS;
    if (siguiente == sale) {
        perdidas = perdidas + 1;
        return;
    }
    cola[entra] = letra;
    entra = siguiente;
}

// endregion

// region: preparar
static void preparar(void) {
    RCC_APB2ENR |= 1u << 4 | 1u << 14; // reloj para el puerto C y el puerto serie
    GPIOC_CRH = 0x44444411;
    EXTI_RTSR |= 1u << 0;
    EXTI_IMR |= 1u << 0;                 // primer permiso: el periférico
    USART1_CR1 |= RXNEIE;                // el puerto serie ya está encendido y a su velocidad
    NVIC_IPR[USART1] = 0x10;             // más urgente que el botón
    NVIC_IPR[EXTI0] = 0x20;
    NVIC_ISER0 = 1u << EXTI0;            // segundo permiso: el NVIC
    NVIC_ISER1 = 1u << (USART1 - 32);
    SYST_RVR = 399;
    SYST_CSR = 7;
    __asm__ volatile("cpsie i" : : : "memory"); // tercero: el procesador
}

// endregion

// region: bucle
static void dibujar(void) { // el trabajo largo: repinta una pantalla de 256 puntos
    for (uint32_t i = 0; i < 256; i++) {
        pantalla[i] = (uint8_t)(i ^ tics);
    }
}

int main(void) {
    uint32_t dibujado = 0; // en qué tic se dibujó por última vez
    preparar();
    for (;;) {
        if (pulsado) {
            pulsado = false;
            GPIOC_BSRR = 1u << 8; // enciende la luz azul
        }
        if (sale != entra) {
            uint8_t letra = cola[sale];
            sale = (sale + 1) % SITIOS;
            USART1_DR = letra ^ 0x20; // la devuelve cambiando mayúsculas por minúsculas
        }
        if (tics - dibujado >= 5) {
            dibujado += 5;
            dibujar();
        }
    }
}
// endregion
