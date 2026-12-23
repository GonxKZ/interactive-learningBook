struct Nave {
    int escudo;
    int vidas;
    constexpr Nave() : escudo{100} {}
};

constexpr int vidas_iniciales() {
    Nave n{};
    return n.vidas;
}

static_assert(vidas_iniciales() == 0);
