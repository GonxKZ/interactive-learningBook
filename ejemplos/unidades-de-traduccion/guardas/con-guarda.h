#ifndef ESTRATOS_SUELO_H
#define ESTRATOS_SUELO_H

struct particula {
    float x, y;
};

static inline bool en_el_suelo(const struct particula *p) {
    return p->y <= 0;
}

#endif
