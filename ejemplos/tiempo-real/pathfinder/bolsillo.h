#include <stdint.h>

// region: tipos
typedef struct Mutex Mutex;

typedef struct {
    uint64_t   *cima;        // dónde se quedó su pila
    const char *nombre;
    int         propia;      // la prioridad que le dimos
    int         prioridad;   // con la que compite ahora
    int         despierta;   // no antes de este tic
    Mutex      *espera;      // el mutex que quiere, si no lo ha conseguido
    int         tomados;     // cuántos tiene ahora mismo
} Tarea;

struct Mutex {
    Tarea *duena;            // quién lo tiene, si alguien lo tiene
    int    techo;            // la prioridad más alta de quienes lo usan
};
// endregion

enum { TAREAS = 4, FIN = 16 };
extern int ahora;
extern Tarea tareas[TAREAS];

void crear(int cual, const char *nombre, int prioridad, void (*funcion)(void));
void arrancar(void);
void parar(void);
void trabajar(int tics);
void hasta(int tic);
void tomar(Mutex *mutex);
void soltar(Mutex *mutex);
