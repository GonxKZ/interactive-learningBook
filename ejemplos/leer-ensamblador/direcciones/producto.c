struct producto {
    int codigo;
    short anio;
    char estante;
    long precio;
    long unidades;
};

long precio(const struct producto *lista, long i) {
    return lista[i].precio;
}

long estante(const struct producto *p) {
    return p->estante;
}

long elemento(const int *v, long i) {
    return v[i + 2];
}
