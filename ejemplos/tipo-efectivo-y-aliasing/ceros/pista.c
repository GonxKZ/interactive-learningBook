#include "pista.h"

void silenciar(struct pista *p) {
    for (int i = 0; i < p->cuantas; ++i)
        p->muestras[i] = 0.0f;
}
