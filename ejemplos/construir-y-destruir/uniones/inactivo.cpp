union Numero {
    int entero;
    float real;
};

constexpr int mirar() {
    Numero n{.real = 1.0F};
    return n.entero;
}

static_assert(mirar() == 0);
