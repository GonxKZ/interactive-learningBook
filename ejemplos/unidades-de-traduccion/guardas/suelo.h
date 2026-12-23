struct particula {
    float x, y;
};

static inline bool en_el_suelo(const struct particula *p) {
    return p->y <= 0;
}
