struct Nave {
    int escudo = 100;
    int vidas = 3;
};

constexpr int vidas_iniciales() {
    Nave n{};
    return n.vidas;
}

static_assert(vidas_iniciales() == 3);
static_assert(Nave{.escudo = 50}.vidas == 3);
