// Un trabajo de 1024 trozos entre dos procesadores que no van igual de rápido. El reloj es una cuenta.
#include <algorithm>
#include <array>
#include <cstdio>

constexpr int TROZOS = 1024;

struct Procesador {
    double por_milisegundo;  // trozos que hace
    double pedir = 0.01;     // ms que le cuesta coger trabajo
    double tarda(int trozos) const { return pedir + trozos / por_milisegundo; }
};

struct Final {
    double a, b;  // cuándo acaba cada uno
    double total() const { return std::max(a, b); }
};

// region: fijo
/** Se decide antes de empezar cuántos trozos hace A. */
Final fijo(Procesador a, Procesador b, int de_a) {
    return {a.tarda(de_a), b.tarda(TROZOS - de_a)};
}
// endregion

// region: cola
/** El que está libre se lleva los siguientes, hasta que no quedan. */
Final cola(Procesador a, Procesador b, int de_golpe) {
    double hora_a = 0, hora_b = 0;
    for (int quedan = TROZOS; quedan > 0;) {
        const int coge = std::min(quedan, de_golpe);
        if (hora_a <= hora_b) hora_a += a.tarda(coge);
        else hora_b += b.tarda(coge);
        quedan -= coge;
    }
    return {hora_a, hora_b};
}
// endregion

int main() {
    // Velocidades inventadas: B va a dos tercios de lo que va A.
    const Procesador a{60}, b{40};
    struct Caso {
        const char *nombre;
        Procesador a, b;
    };
    const std::array casos{Caso{"como se esperaba", a, b}, Caso{"A, a la mitad", {30}, b}, Caso{"B, a la mitad", a, {20}}};

    std::printf("%-22s", "ms");
    for (const Caso &c : casos) std::printf(" %18s", c.nombre);
    std::printf("\n");
    auto fila = [&](const char *nombre, auto reparto) {
        std::printf("%-22s", nombre);
        for (const Caso &c : casos) std::printf(" %18.1f", reparto(c).total());
        std::printf("\n");
    };
    fila("todo en A", [](const Caso &c) { return Final{c.a.tarda(TROZOS), 0}; });
    fila("todo en B", [](const Caso &c) { return Final{0, c.b.tarda(TROZOS)}; });
    fila("la mitad a cada uno", [](const Caso &c) { return fijo(c.a, c.b, TROZOS / 2); });
    fila("el 60 % en A", [](const Caso &c) { return fijo(c.a, c.b, TROZOS * 3 / 5); });
    fila("sobre la marcha, de 8", [](const Caso &c) { return cola(c.a, c.b, 8); });

    std::printf("\ncon A a la mitad\n%-22s %10s %14s\n", "trozos de una vez", "tarda", "uno espera");
    for (int golpe : {1, 4, 16, 64, 256, 512}) {
        const Final f = cola({30}, b, golpe);
        std::printf("%-22d %7.1f ms %11.1f ms\n", golpe, f.total(), f.total() - std::min(f.a, f.b));
    }
}
