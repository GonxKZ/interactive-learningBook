#include <stdio.h>

// region: tipos
static const float DT = 1.0f / 128.0f;

struct particula;

struct clase {
    const char *nombre;
    void (*mover)(struct particula *);
};

struct particula {
    const struct clase *clase;
    float y, vy;
    int edad;
};
// endregion

// region: funciones
static void mover_humo(struct particula *p) {
    p->vy = (p->vy + 0.5f * DT) * (127.0f / 128.0f);
    p->y += p->vy * DT;
}

static const struct clase HUMO = {"humo", mover_humo};

static void mover_chispa(struct particula *p) {
    if (++p->edad == 3) p->clase = &HUMO;
    p->vy -= 1.0f * DT;
    p->y += p->vy * DT;
}

static const struct clase CHISPA = {"chispa", mover_chispa};
// endregion

// region: main
int main(void) {
    struct particula p = {.clase = &CHISPA, .y = 1.0f};
    for (int paso = 1; paso <= 5; paso++) {
        float antes = p.vy;
        p.clase->mover(&p);
        printf("paso %d: %s, ahora es %s\n", paso, p.vy < antes ? "baja más deprisa" : "frena la caída",
               p.clase->nombre);
    }
}
// endregion
