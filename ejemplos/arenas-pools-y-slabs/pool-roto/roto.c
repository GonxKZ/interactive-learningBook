#include <stddef.h>
#include <stdio.h>

struct bala {
    float x, y, vx, vy;
    int dano;
};

union casilla {
    union casilla *siguiente;
    struct bala bala;
};

static union casilla casillas[4];
static union casilla *libre;

static void preparar(void) {
    for (int i = 0; i < 3; i++) casillas[i].siguiente = &casillas[i + 1];
    casillas[3].siguiente = nullptr;
    libre = &casillas[0];
}

static struct bala *pedir(void) {
    union casilla *c = libre;
    if (c == nullptr) return nullptr;
    libre = c->siguiente;
    return &c->bala;
}

static void liberar(struct bala *b) {
    union casilla *c = (union casilla *)b;
    c->siguiente = libre;
    libre = c;
}

static int numero(const struct bala *b) { return (int)((const union casilla *)b - casillas); }

// region: uso
int main(void) {
    setvbuf(stdout, nullptr, _IONBF, 0);   // que se vea lo escrito aunque el programa muera
    preparar();
    struct bala *a = pedir();
    liberar(a);
    a->x = 1.5f, a->y = 2.5f;   // a ya no es de nadie
    for (int i = 1; i <= 3; i++) printf("petición %d: casilla %d\n", i, numero(pedir()));
}
// endregion
