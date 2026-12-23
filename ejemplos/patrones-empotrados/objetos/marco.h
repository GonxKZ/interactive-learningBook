#include <stddef.h>

enum { SITIOS = 8, TIEMPO = 0 };              // TIEMPO es el evento del despertador

// region: objeto
typedef struct { int que, dato; } Evento;

typedef struct {
    const char *nombre;
    void      (*tratar)(Evento evento);       // su máquina de estados
    Evento      cola[SITIOS];
    int         primero, hay;
    int         faltan;                       // ms para que suene su despertador, o 0 si no lo ha puesto
} Objeto;
// endregion

/** Los del programa, del más urgente al que menos. El último es NULL. */
extern Objeto *const objetos[];
extern int ahora;

void publicar(Objeto *para, int que, int dato);
void despertar_en(Objeto *quien, int ms);
void un_milisegundo(void);
void atender(void);
