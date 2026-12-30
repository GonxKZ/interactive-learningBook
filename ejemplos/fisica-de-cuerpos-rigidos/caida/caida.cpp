#include <print>

// region: tres
struct Cosa {
    double x = 0, v = 0;
};
constexpr double A = 10;  // la aceleración, siempre la misma

void explicito(Cosa& c, double h) {
    c.x += c.v * h;
    c.v += A * h;
}

void semiimplicito(Cosa& c, double h) {
    c.v += A * h;
    c.x += c.v * h;
}
// endregion

int main() {
    std::println("un paso dura    explícito    semiimplícito    exacto");
    for (int por_segundo : {1, 10, 100}) {
        Cosa a, b;
        double h = 1.0 / por_segundo;
        for (int k = 0; k < 10 * por_segundo; ++k) {
            explicito(a, h);
            semiimplicito(b, h);
        }
        std::println("{:10} s{:11.1f} m{:15.1f} m{:8.1f} m", h, a.x, b.x, A * 10 * 10 / 2);
    }
}
