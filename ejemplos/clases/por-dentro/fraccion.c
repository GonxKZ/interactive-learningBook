struct fraccion {
    int num;
    int den;
};

int numerador(const struct fraccion *f) { return f->num; }
void cambiar(struct fraccion *f, int num) { f->num = num; }
