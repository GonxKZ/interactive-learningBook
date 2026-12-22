struct particula {
    int x, v;
};

int tres_pasos(void) {
    struct particula p = {0, 3};
    for (int paso = 1; paso <= 3; paso++)
        p.x = p.x + p.v;
    return p.x;
}
