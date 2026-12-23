#include <cstdint>
#include <print>

// region: vector
// Solo lleva las cuentas: cuántos hay, cuántos caben y cuántas copias van.
struct Vector {
    std::int64_t reparto;  // encoge al bajar a 1/reparto de la capacidad
    std::int64_t n = 0;
    std::int64_t m = 1;
    std::int64_t copias = 0;

    void meter() {
        if (n == m) mudar(2 * m);
        ++n;
    }
    void sacar() {
        --n;
        if (m > 1 && n == m / reparto) mudar(m / 2);
    }
    void mudar(std::int64_t capacidad) {
        copias += n;
        m = capacidad;
    }
};
// endregion

int main() {
    for (std::int64_t reparto : {2, 4}) {
        Vector v{reparto};
        for (int i = 0; i < 1025; ++i) v.meter();
        const std::int64_t antes = v.copias;
        for (int i = 0; i < 1000; ++i) {
            v.sacar();
            v.meter();
        }
        std::println("encoger a 1/{}: {} copias en 2000 operaciones",
                     reparto, v.copias - antes);
    }
}
