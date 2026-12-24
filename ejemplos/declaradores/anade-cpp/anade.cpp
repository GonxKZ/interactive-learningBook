#include <print>

struct Punto {
    int x, y;
    int suma() const { return x + y; }
};

int total(Punto const (&puntos)[3], int Punto::* cual) {
    int suma = 0;
    for (Punto const& punto : puntos) suma += punto.*cual;
    return suma;
}

template <typename... Ts>
int cuantos(Ts const&... valores) {
    return sizeof...(valores);
}

int main() {
    Punto puntos[3]{{1, 10}, {2, 20}, {3, 30}};
    std::println("{} {}", total(puntos, &Punto::x), total(puntos, &Punto::y));

    int (Punto::*funcion)() const = &Punto::suma;
    std::println("{}", (puntos[2].*funcion)());
    std::println("{}", cuantos(1, "dos", 3.0));
}
