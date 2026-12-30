struct Reserva {
    int* sitio;
    constexpr Reserva(int n) : sitio{new int(n)} {}
    constexpr ~Reserva() { delete sitio; }
};

constexpr int probar() {
    Reserva una{7};
    return *una.sitio;
}
static_assert(probar() == 7, "");
