#include <pthread.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

// Un error por función. El programa provoca solo el que se le pide.

static void fuera_del_bloque() {
    char *a = malloc(24);
    a[24] = 'x';
    free(a);
}

static void fuera_y_muy_lejos() {
    char *a = malloc(100), *b = malloc(100);
    long hasta_b = b - a;
    a[hasta_b] = 'x';
    free(a);
    free(b);
}

static void fuera_en_la_pila() {
    int casillas[4] = {};
    volatile int i = 4;
    volatile int fuera = casillas[i];
    (void)fuera;
}

static void fuera_del_campo() {
    struct { char apodo[24]; int administrador; } j = {};
    strcpy(j.apodo, "Reinas de los Siete Mares");
}

static void uso_tras_liberar() {
    char *a = malloc(24);
    free(a);
    a[0] = 'x';
}

static void uso_mucho_despues() {
    char *a = malloc(24);
    free(a);
    for (int i = 0; i < 400; i++)
        free(malloc(1 << 20));
    char *b = malloc(24);
    a[0] = 'x';
    free(b);
}

static void libera_dos_veces() {
    char *a = malloc(24);
    free(a);
    free(a);
}

static int *una_local() {
    int local = 7;
    int *p = &local;
    return p;
}

static void uso_tras_volver() {
    int *p = una_local();
    *p = 8;
}

static void lee_sin_escribir() {
    int *a = malloc(sizeof *a);
    if (*a > 3)
        puts("mayor");
    free(a);
}

static void pierde_un_bloque() {
    char *a = malloc(24);
    a[0] = 'x';
    a = nullptr;
}

static void se_pasa_del_maximo() {
    volatile int mayor = 2147483647;
    mayor = mayor + 1;
}

static int visitas = 0;
static void *contar(void *) {
    visitas++;
    return nullptr;
}

static void carrera() {
    pthread_t a, b;
    pthread_create(&a, nullptr, contar, nullptr);
    pthread_create(&b, nullptr, contar, nullptr);
    pthread_join(a, nullptr);
    pthread_join(b, nullptr);
}

static void otro_tipo() {
    int entero = 1;
    float *decimal = (float *)&entero;
    *decimal = 0;
}

static void misma_direccion() {
    char *a = malloc(24);
    free(a);
    char *b = malloc(24);
    puts(a == b ? "creo que es el mismo" : "es otro");
    free(b);
}

static const struct {
    const char *nombre;
    void (*provocar)();
} ERRORES[] = {
    {"fuera-del-bloque", fuera_del_bloque},
    {"fuera-y-muy-lejos", fuera_y_muy_lejos},
    {"fuera-en-la-pila", fuera_en_la_pila},
    {"fuera-del-campo", fuera_del_campo},
    {"uso-tras-liberar", uso_tras_liberar},
    {"uso-mucho-despues", uso_mucho_despues},
    {"libera-dos-veces", libera_dos_veces},
    {"uso-tras-volver", uso_tras_volver},
    {"lee-sin-escribir", lee_sin_escribir},
    {"pierde-un-bloque", pierde_un_bloque},
    {"se-pasa-del-maximo", se_pasa_del_maximo},
    {"carrera", carrera},
    {"otro-tipo", otro_tipo},
    {"misma-direccion", misma_direccion},
};

int main(int argc, char *argv[]) {
    for (size_t i = 0; i < sizeof ERRORES / sizeof *ERRORES; i++)
        if (argc > 1 && strcmp(argv[1], ERRORES[i].nombre) == 0)
            ERRORES[i].provocar();
}
