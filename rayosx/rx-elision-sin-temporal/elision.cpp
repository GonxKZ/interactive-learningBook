struct Grande {
    long datos[8];
};

Grande hacer() {
    Grande g{};
    g.datos[0] = 7;
    return g;
}

Grande de_otro();
void usar(const Grande& g);

void llamar() {
    Grande a = de_otro();
    usar(a);
}
