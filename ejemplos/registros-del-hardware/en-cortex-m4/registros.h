// Registros del STM32F100, con los nombres y las direcciones que publica ST.
#include <stdint.h>

typedef struct {
    volatile uint32_t CRL;
    volatile uint32_t CRH;
    volatile uint32_t IDR;
    volatile uint32_t ODR;
    volatile uint32_t BSRR;
    volatile uint32_t BRR;
    volatile uint32_t LCKR;
} GPIO_TypeDef;

#define RCC_APB2ENR (*(volatile uint32_t *)0x40021018)
#define EXTI_PR     (*(volatile uint32_t *)0x40010414)
#define GPIOC       ((GPIO_TypeDef *)0x40011000)
