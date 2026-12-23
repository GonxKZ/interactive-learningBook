struct fraccion {
    int num;
    int den;
};

struct racion {
    struct fraccion parte;
    int gramos;
    bool servida;
};

void racion_servir(struct racion *esta) { esta->servida = true; }
bool racion_servida(const struct racion *esta) { return esta->servida; }
