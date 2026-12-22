#include <stdint.h>

// region: tarea
typedef struct {
    uint64_t   *cima;       // dónde se quedó su pila
    const char *nombre;
    int         prioridad;  // cuanto mayor, antes
    int         despierta;  // el tic en que vuelve a estar lista
} Tarea;
// endregion

extern int    ahora;        // tics desde el arranque
extern Tarea *actual;       // quien tiene el procesador

void crear(const char *nombre, int prioridad, void (*funcion)(void));
void dormir(int tics);
void esperar(void);         // hasta que alguien llame a despertar
void despertar(Tarea *tarea);
void arrancar(int tics);
