constexpr const int& mayor(const int& a, const int& b) {
    return a > b ? a : b;
}
constexpr int elegir() {
    const int& nota = mayor(7, 5);
    return nota;
}
constexpr int elegida = elegir();
