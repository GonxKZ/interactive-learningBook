struct Cuenta {
    int total;
};

int cuenta_sumar(struct Cuenta* self, int n) {
    self->total += n;
    return self->total;
}
