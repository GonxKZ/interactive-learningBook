#include <stdlib.h>
#include <string.h>
#include "xml.h"

size_t nodos, paginas;

// region: bloque
enum { POR_PAGINA = 800 };

struct pagina {
    struct pagina *otra;
    struct nodo nodos[POR_PAGINA];
};

static struct nodo *pide_nodo(void)
{
    static struct pagina *actual;
    static size_t usados = POR_PAGINA;
    if (usados == POR_PAGINA) {
        struct pagina *nueva = calloc(1, sizeof *nueva);
        if (nueva == nullptr) abort();
        nueva->otra = actual;
        actual = nueva;
        usados = 0;
        ++paginas;
    }
    ++nodos;
    return &actual->nodos[usados++];
}
// endregion

// region: arbol
static struct nodo *cuelga(struct nodo *padre)
{
    struct nodo *nuevo = pide_nodo(), *primero = padre->primer_hijo;
    if (primero == nullptr) {
        padre->primer_hijo = nuevo->anterior = nuevo;
    } else {
        nuevo->anterior = primero->anterior;
        primero->anterior->siguiente = nuevo;
        primero->anterior = nuevo;
    }
    return nuevo;
}

struct nodo *ultimo_hijo(const struct nodo *padre)
{
    return padre->primer_hijo ? padre->primer_hijo->anterior : nullptr;
}
// endregion

// region: texto
/// Lee desde s hasta el «<» y va dejando el resultado en el mismo sitio.
/// Devuelve dónde está el «<».
static char *arregla(char *s)
{
    static const struct { const char *largo; char corto; } cambios[] = {
        {"&lt;", '<'}, {"&gt;", '>'}, {"&amp;", '&'},
    };
    char *escribe = s;
    while (*s != '<' && *s != '\0') {
        size_t leidos = 1;
        char letra = *s;
        for (size_t i = 0; letra == '&' && i < 3; ++i)
            if (strncmp(s, cambios[i].largo, strlen(cambios[i].largo)) == 0) {
                letra = cambios[i].corto;
                leidos = strlen(cambios[i].largo);
                break;
            }
        if (*escribe != letra) *escribe = letra;
        ++escribe;
        s += leidos;
    }
    if (escribe != s) *escribe = '\0';
    return s;
}
// endregion

/// Recursivo y sin comprobar que esté bien escrito. No es para usarlo con
/// archivos que lleguen de fuera, ni con elementos que mezclen texto y otros
/// elementos.
static char *elemento(char *s, struct nodo *padre)
{
    struct nodo *yo = cuelga(padre);
    yo->nombre = ++s;                       // detrás del «<»
    s = strchr(s, '>');
    *s++ = '\0';
    yo->texto = s;
    s = arregla(s);
    while (s[1] != '/')
        s = elemento(s, yo);
    *s = '\0';                              // el «<» del cierre
    return strchr(s + 1, '>') + 1;
}

struct nodo *analiza(char *s)
{
    static struct nodo documento;
    elemento(s, &documento);
    return documento.primer_hijo;
}
