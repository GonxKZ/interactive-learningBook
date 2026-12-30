struct Porcentaje {
    int valor;
};

consteval Porcentaje porciento(int v) {
    if (v < 0 || v > 100) throw "un porcentaje va de 0 a 100";
    return {v};
}

constexpr Porcentaje iva = porciento(21);
constexpr Porcentaje mal = porciento(130);
