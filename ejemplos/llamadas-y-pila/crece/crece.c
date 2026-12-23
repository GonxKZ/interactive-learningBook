#include <stdint.h>
#include <stdio.h>

static uintptr_t primera;

/* Dice cuánto ha cambiado la dirección de «aqui» desde la primera llamada. */
[[gnu::noinline]] void entra(int nivel) {
    int aqui = nivel;
    uintptr_t direccion = (uintptr_t)&aqui;
    if (nivel == 1) primera = direccion;
    printf("nivel %d: %ld bytes\n", nivel, (long)(direccion - primera));
    if (nivel < 4) entra(nivel + 1);
    printf("de vuelta en el nivel %d\n", nivel);
}

int main(void) {
    entra(1);
}
