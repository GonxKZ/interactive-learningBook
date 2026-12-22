struct figura;

struct operaciones {
    const char *nombre;
    double (*area)(const struct figura *);
};

struct figura {
    const struct operaciones *ops;
};

double area_circulo(const struct figura *f);

double suma_directa(const struct figura *const *v, int n) {
    double total = 0;
    for (int i = 0; i < n; i++)
        total += area_circulo(v[i]);
    return total;
}

double suma_por_tabla(const struct figura *const *v, int n) {
    double total = 0;
    for (int i = 0; i < n; i++)
        total += v[i]->ops->area(v[i]);
    return total;
}
