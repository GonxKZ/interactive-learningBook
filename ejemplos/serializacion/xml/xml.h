// Un XML de juguete, solo con elementos y texto, que se analiza encima de
// los bytes del archivo.
#include <stddef.h>

// region: nodo
struct nodo {
    char *nombre, *texto;            // apuntan a los bytes del archivo
    struct nodo *primer_hijo;
    struct nodo *anterior;           // en el primero, el último hermano
    struct nodo *siguiente;
};
// endregion

struct nodo *analiza(char *s);       // cambia lo que hay en s
struct nodo *ultimo_hijo(const struct nodo *padre);
extern size_t nodos, paginas;
