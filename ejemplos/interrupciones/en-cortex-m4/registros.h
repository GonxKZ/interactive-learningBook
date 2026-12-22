#pragma once
#include <stdint.h>

#define RCC_APB2ENR (*(volatile uint32_t *)0x40021018)
#define GPIOC_CRH   (*(volatile uint32_t *)0x40011004)
#define GPIOC_BSRR  (*(volatile uint32_t *)0x40011010)

#define EXTI_IMR  (*(volatile uint32_t *)0x40010400) // qué patas pueden avisar
#define EXTI_RTSR (*(volatile uint32_t *)0x40010408) // cuáles avisan al subir
#define EXTI_PR   (*(volatile uint32_t *)0x40010414) // cuáles han avisado

#define USART1_SR  (*(volatile uint32_t *)0x40013800)
#define USART1_DR  (*(volatile uint32_t *)0x40013804)
#define USART1_CR1 (*(volatile uint32_t *)0x4001380C)
#define RXNEIE     (1u << 5) // avisa cuando llegue una letra

#define SYST_CSR (*(volatile uint32_t *)0xE000E010)
#define SYST_RVR (*(volatile uint32_t *)0xE000E014)

#define NVIC_ISER0 (*(volatile uint32_t *)0xE000E100) // interrupciones 0 a 31
#define NVIC_ISER1 (*(volatile uint32_t *)0xE000E104) // de la 32 a la 63
#define NVIC_IPR   ((volatile uint8_t *)0xE000E400)   // un byte de prioridad por interrupción

enum { EXTI0 = 6, USART1 = 37 };
