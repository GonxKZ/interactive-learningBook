/*
 * Numera los objetos de Python y avisa de cuándo muere cada uno.
 *
 * En CPython un objeto muere en cuanto nadie lo nombra, y su dirección se la puede llevar el siguiente. Guardar una
 * referencia para seguirlo cambiaría cuándo muere, así que se le pregunta al propio intérprete, que llama a «suceso»
 * cada vez que crea o destruye uno. Las dos declaraciones son las de la documentación de Python 3.13, para no
 * depender de sus cabeceras.
 *
 * Mientras se ejecuta su «__del__», un objeto ya consta como muerto y todavía se usa. Por eso el que muere no se
 * olvida hasta que otro nace en su sitio: si se vuelve a ver antes, es el mismo.
 */
#include <stddef.h>
#include <stdint.h>

typedef int (*Observador)(void *objeto, int suceso, void *dato);
int PyRefTracer_SetTracer(Observador observador, void *dato);

enum { CREA = 0, DESTRUYE = 1, CUANTOS = 1 << 18, CASILLAS = 1 << 12 };

static struct { void *objeto; int siguiente; int muerto; } vistos[CUANTOS];
static int casillas[CASILLAS];
static int usados = 1; /* el 0 significa «ninguno» */

/* El eslabón que lleva al objeto de una dirección, o el último de su casilla si no está. */
static int *buscar(const void *objeto) {
    int *lugar = &casillas[((uintptr_t)objeto >> 4) % CASILLAS];
    while (*lugar != 0 && vistos[*lugar].objeto != objeto) lugar = &vistos[*lugar].siguiente;
    return lugar;
}

static int suceso(void *objeto, int cual, void *dato) {
    (void)dato;
    int *lugar = buscar(objeto);
    if (*lugar == 0) return 0;
    vistos[*lugar].muerto = 1;
    if (cual == CREA) *lugar = vistos[*lugar].siguiente;
    return 0;
}

int empezar(void) { return PyRefTracer_SetTracer(suceso, NULL); }

/* El número de un objeto, desde 1 y por orden de aparición; 0 si no caben más. */
int numero_de(void *objeto) {
    int *lugar = buscar(objeto);
    if (*lugar != 0) return *lugar;
    if (usados == CUANTOS) return 0;
    vistos[usados].objeto = objeto;
    *lugar = usados;
    return usados++;
}

int cuantos(void) { return usados - 1; }

int ha_muerto(int numero) { return vistos[numero].muerto; }

void *direccion_de(int numero) { return vistos[numero].objeto; }
