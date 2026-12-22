#include <stddef.h>

typedef enum { TIEMPO, AVERIA, REPARADO } Evento;

// region: estado
typedef struct Estado Estado;
struct Estado {
    const char   *nombre;
    const Estado *madre;                      // el estado que lo contiene, o NULL
    const Estado *inicial;                    // por cuál de los de dentro se empieza
    void        (*entrar)(void);
    void        (*salir)(void);
    const Estado *(*tratar)(Evento evento);   // a dónde se va, o NULL si no es cosa suya
};
// endregion

extern const Estado *actual;
void empezar(const Estado *primero);
void procesar(Evento evento);
