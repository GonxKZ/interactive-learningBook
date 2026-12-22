struct particula {
    int x, v;
};

void mirar(const struct particula *p);

int tres_pasos(void) {
    struct particula p = {0, 3};
    for (int paso = 1; paso <= 3; paso++)
        p.x = p.x + p.v;
    mirar(&p);
    return p.x;
}
