// Hace de STM32F100 para un programa de Linux en x86-64.
//
// Las páginas en las que la placa tiene sus registros están cerradas, así que cada acceso provoca un fallo
// de página. El manejador del fallo pone en el registro lo que tendría la placa, abre la página, deja pasar
// esa única instrucción, mira qué ha escrito y vuelve a cerrar. El programa que se prueba es el mismo que se
// compilaría para la placa, y aquí queda anotado cada acceso que hace de verdad.
//
// Solo modela lo que usa el capítulo: el reloj del puerto C, sus luces, los avisos pendientes, la llegada de
// un byte por el puerto serie y un canal de DMA.
#define _GNU_SOURCE
#include "placa.h"

#include <signal.h>
#include <stdbool.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/mman.h>
#include <sys/time.h>
#include <ucontext.h>
#include <unistd.h>

enum { PAGINA = 4096, UNA_INSTRUCCION = 1 << 8, ESCRIBIA = 1 << 1 };
enum { RELOJ_C = 1 << 4, RXNE = 1 << 5 };

enum {
    EXTI_PR = 0x40010414,
    GPIOC_CRL = 0x40011000,
    GPIOC_CRH = 0x40011004,
    GPIOC_IDR = 0x40011008,
    GPIOC_ODR = 0x4001100c,
    GPIOC_BSRR = 0x40011010,
    USART1_SR = 0x40013800,
    USART1_DR = 0x40013804,
    DMA1_CCR4 = 0x40020044,
    DMA1_CNDTR4 = 0x40020048,
    DMA1_CMAR4 = 0x40020050,
    RCC_APB2ENR = 0x40021018,
};

static const uint32_t paginas[] = {0x40010000, 0x40011000, 0x40013000, 0x40020000, 0x40021000};
enum { CUANTAS = sizeof paginas / sizeof paginas[0] };
static uint8_t *por_dentro[CUANTAS]; // las mismas páginas, por una puerta que solo usa la placa

// Lo que guardan los periféricos.
static uint32_t relojes, avisos, modo_bajo = 0x44444444, modo_alto = 0x44444444, luces;
static uint32_t estado_serie, dato_serie, dma_direccion, dma_cuantos;

// El acceso que está pasando.
static uint32_t direccion;
static bool escritura;

static uint32_t vigilado;
static void (*al_leerlo)(void);
static bool se_ha_colado;
static char byte_que_llega;
static bool byte_en_camino;

static const char *nombre(uint32_t registro) {
    switch (registro) {
    case EXTI_PR: return "EXTI_PR";
    case GPIOC_CRL: return "GPIOC->CRL";
    case GPIOC_CRH: return "GPIOC->CRH";
    case GPIOC_IDR: return "GPIOC->IDR";
    case GPIOC_ODR: return "GPIOC->ODR";
    case GPIOC_BSRR: return "GPIOC->BSRR";
    case USART1_SR: return "USART1_SR";
    case USART1_DR: return "USART1_DR";
    case DMA1_CCR4: return "DMA1_CCR4";
    case DMA1_CNDTR4: return "DMA1_CNDTR4";
    case DMA1_CMAR4: return "DMA1_CMAR4";
    case RCC_APB2ENR: return "RCC_APB2ENR";
    default: return "(desconocido)";
    }
}

static uint32_t *celda(uint32_t registro) {
    for (int i = 0; i < CUANTAS; i++)
        if (registro / PAGINA == paginas[i] / PAGINA) return (uint32_t *)(por_dentro[i] + registro % PAGINA);
    fprintf(stderr, "en la dirección %#x no hay nada\n", registro);
    _exit(1);
}

// El papel: una línea por acceso. Las que se repiten se juntan.
static char ultima[96];
static long repetida;

static const char *margen(void) { return se_ha_colado ? "        " : ""; }

static void cerrar_linea(void) {
    if (repetida == 0) return;
    printf("%s%s\n", ultima, repetida > 1000 ? "  (más de mil veces)" : repetida > 1 ? "  (varias veces)" : "");
    fflush(stdout);
    repetida = 0;
}

void placa_dice(const char *texto) {
    cerrar_linea();
    printf("%s           %s\n", margen(), texto);
    fflush(stdout);
}

static void anotar(uint32_t valor) {
    char linea[sizeof ultima];
    // Una dirección cambia en cada ejecución y aquí no enseña nada.
    if (direccion == DMA1_CMAR4)
        snprintf(linea, sizeof linea, "%s%-9s  %-11s  dónde está la trama", margen(), "escritura",
                 nombre(direccion));
    else
        snprintf(linea, sizeof linea, "%s%-9s  %-11s  0x%08x", margen(), escritura ? "escritura" : "lectura",
                 nombre(direccion), valor);
    if (repetida > 0 && strcmp(linea, ultima) == 0) {
        repetida++;
        return;
    }
    cerrar_linea();
    strcpy(ultima, linea);
    repetida = 1;
}

static bool es_salida(int pata) {
    uint32_t cuatro = pata < 8 ? modo_bajo >> (4 * pata) : modo_alto >> (4 * (pata - 8));
    return (cuatro & 3) != 0;
}

static void ver_luces(uint32_t antes) {
    uint32_t cambian = antes ^ luces;
    if (es_salida(8) && (cambian & 1u << 8))
        placa_dice(luces & 1u << 8 ? "se enciende la luz azul" : "se apaga la luz azul");
    if (es_salida(9) && (cambian & 1u << 9))
        placa_dice(luces & 1u << 9 ? "se enciende la luz verde" : "se apaga la luz verde");
}

static uint32_t lo_que_lee(void) {
    if (direccion / PAGINA == GPIOC_CRL / PAGINA && (relojes & RELOJ_C) == 0) return 0;
    switch (direccion) {
    case EXTI_PR: return avisos;
    case GPIOC_CRL: return modo_bajo;
    case GPIOC_CRH: return modo_alto;
    case GPIOC_IDR:
    case GPIOC_ODR: return luces;
    case USART1_SR: return estado_serie;
    case USART1_DR: return dato_serie;
    case RCC_APB2ENR: return relojes;
    default: return 0;
    }
}

static void copiar_por_dma(void) {
    const char *trama = (const char *)(uintptr_t)dma_direccion;
    char texto[128];
    snprintf(texto, sizeof texto, "el DMA empieza y lee: %.*s", (int)dma_cuantos, trama);
    placa_dice(texto);
}

static void tras_escribir(uint32_t valor) {
    if (direccion / PAGINA == GPIOC_CRL / PAGINA && (relojes & RELOJ_C) == 0) {
        placa_dice("no pasa nada: el puerto C no tiene reloj");
        return;
    }
    uint32_t antes = luces;
    switch (direccion) {
    case EXTI_PR: avisos &= ~valor; break; // un 1 borra ese aviso y un 0 no lo toca
    case GPIOC_CRL: modo_bajo = valor; break;
    case GPIOC_CRH: modo_alto = valor; break;
    case GPIOC_ODR: luces = valor & 0xffff; break;
    case GPIOC_BSRR: luces = (luces & ~(valor >> 16)) | (valor & 0xffff); break;
    case DMA1_CMAR4: dma_direccion = valor; break;
    case DMA1_CNDTR4: dma_cuantos = valor; break;
    case DMA1_CCR4:
        if (valor & 1) copiar_por_dma();
        break;
    case RCC_APB2ENR: relojes = valor; break;
    default: break;
    }
    ver_luces(antes);
}

static void puerta(int permisos) {
    mprotect((void *)(uintptr_t)(direccion / PAGINA * PAGINA), PAGINA, permisos);
}

static void al_tocar_un_registro(int, siginfo_t *info, void *contexto) {
    ucontext_t *procesador = contexto;
    direccion = (uint32_t)(uintptr_t)info->si_addr & ~3u;
    escritura = (procesador->uc_mcontext.gregs[REG_ERR] & ESCRIBIA) != 0;
    *celda(direccion) = lo_que_lee();
    puerta(PROT_READ | PROT_WRITE);
    procesador->uc_mcontext.gregs[REG_EFL] |= UNA_INSTRUCCION;
    sigaddset(&procesador->uc_sigmask, SIGALRM);
}

static void tras_la_instruccion(int, siginfo_t *, void *contexto) {
    ucontext_t *procesador = contexto;
    procesador->uc_mcontext.gregs[REG_EFL] &= ~(greg_t)UNA_INSTRUCCION;
    sigdelset(&procesador->uc_sigmask, SIGALRM);
    uint32_t valor = *celda(direccion);
    puerta(PROT_NONE);
    anotar(valor);
    if (escritura) {
        tras_escribir(valor);
        return;
    }
    if (direccion == USART1_DR) estado_serie &= ~(uint32_t)RXNE; // quien lee el dato se lo lleva
    if (direccion == vigilado) {
        vigilado = 0;
        cerrar_linea();
        se_ha_colado = true;
        al_leerlo();
        cerrar_linea();
        se_ha_colado = false;
    }
}

static void suena_el_despertador(int) {
    if (byte_en_camino) {
        byte_en_camino = false;
        dato_serie = (uint8_t)byte_que_llega;
        estado_serie |= RXNE;
        placa_dice("llega un byte y el periférico pone RXNE a 1");
        setitimer(ITIMER_REAL, &(struct itimerval){.it_value = {1, 0}}, nullptr);
        return;
    }
    placa_dice("un segundo después, el programa sigue esperando");
    _exit(0);
}

void placa_llega_un_byte_en(int ms, char byte) {
    byte_que_llega = byte;
    byte_en_camino = true;
    setitimer(ITIMER_REAL, &(struct itimerval){.it_value = {0, ms * 1000}}, nullptr);
}

void placa_avisos_pendientes(uint32_t cuales) { avisos = cuales; }

void placa_ensena_avisos(void) {
    char texto[64];
    snprintf(texto, sizeof texto, "avisos que quedan: 0x%08x", avisos);
    placa_dice(texto);
}

void placa_se_cuela_tras_leer(const volatile uint32_t *registro, void (*otro)(void)) {
    vigilado = (uint32_t)(uintptr_t)registro;
    al_leerlo = otro;
}

__attribute__((constructor)) static void encender_la_placa(void) {
    int memoria = memfd_create("placa", 0);
    if (memoria < 0 || ftruncate(memoria, (off_t)PAGINA * CUANTAS) != 0) exit(1);
    for (int i = 0; i < CUANTAS; i++) {
        off_t desde = (off_t)PAGINA * i;
        void *fuera = mmap((void *)(uintptr_t)paginas[i], PAGINA, PROT_NONE, MAP_SHARED | MAP_FIXED_NOREPLACE,
                           memoria, desde);
        por_dentro[i] = mmap(nullptr, PAGINA, PROT_READ | PROT_WRITE, MAP_SHARED, memoria, desde);
        if (fuera == MAP_FAILED || por_dentro[i] == MAP_FAILED) exit(1);
    }
    struct sigaction accion = {.sa_flags = SA_SIGINFO | SA_NODEFER};
    sigaddset(&accion.sa_mask, SIGALRM);
    accion.sa_sigaction = al_tocar_un_registro;
    sigaction(SIGSEGV, &accion, nullptr);
    accion.sa_sigaction = tras_la_instruccion;
    sigaction(SIGTRAP, &accion, nullptr);
    sigaction(SIGALRM, &(struct sigaction){.sa_handler = suena_el_despertador}, nullptr);
}

__attribute__((destructor)) static void apagar_la_placa(void) { cerrar_linea(); }
