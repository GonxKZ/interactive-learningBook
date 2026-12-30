constexpr int sumar(const int (&notas)[3]) {
    int suma = 0;
    for (int i = 0; i <= 3; ++i) suma += notas[i];
    return suma;
}
constexpr int total = sumar({7, 5, 9});
