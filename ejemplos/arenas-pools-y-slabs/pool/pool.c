#include <stddef.h>
#include <stdio.h>

struct bala {
    float x, y, vx, vy;
    int dano;
};

// region: pool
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
// endregion

static void ver(const char *que) {
    printf("%-14s libre", que);
    for (union casilla *c = libre; c != nullptr; c = c->siguiente) printf(" -> %d", (int)(c - casillas));
    printf(" -> fin\n");
}

static int numero(const struct bala *b) { return (int)((const union casilla *)b - casillas); }

// region: uso
int main(void) {
    preparar();
    ver("al empezar");
    struct bala *a = pedir(), *b = pedir(), *c = pedir();
    ver("tres pedidas");
    liberar(a);
    ver("liberada a");
    liberar(c);
    ver("liberada c");
    struct bala *d = pedir();
    printf("d cae en la casilla %d\n", numero(d));
    liberar(b);
    liberar(b);
    struct bala *e = pedir(), *f = pedir();
    printf("b liberada dos veces: e en la %d, f en la %d\n", numero(e), numero(f));
}
// endregion
