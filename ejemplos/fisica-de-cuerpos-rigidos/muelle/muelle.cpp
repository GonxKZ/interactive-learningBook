// Una bola de 1 kg en un muelle sin rozamiento. Se estira un metro, se suelta y se mira la energía.
#include <print>

constexpr double K = 40;  // N/m: va y vuelve una vez por segundo, más o menos
constexpr double H = 1.0 / 60;

struct Bola {
    double x = 1, v = 0;
};

// region: euler
void explicito(Bola& b) {
    double a = -K * b.x;
    b.x += b.v * H;
    b.v += a * H;
}

void semiimplicito(Bola& b) {
    b.v += -K * b.x * H;
    b.x += b.v * H;
}
// endregion

// region: rk4
struct Cambio {
    double x, v;
};

Cambio mirar(const Bola& b, Cambio c, double h) {
    Bola alli{b.x + c.x * h, b.v + c.v * h};
    return {alli.v, -K * alli.x};
}

void rk4(Bola& b) {
    Cambio a = mirar(b, {0, 0}, 0);
    Cambio m = mirar(b, a, H / 2);
    Cambio n = mirar(b, m, H / 2);
    Cambio z = mirar(b, n, H);
    b.x += H / 6 * (a.x + 2 * m.x + 2 * n.x + z.x);
    b.v += H / 6 * (a.v + 2 * m.v + 2 * n.v + z.v);
}
// endregion

double energia(const Bola& b) { return K * b.x * b.x / 2 + b.v * b.v / 2; }

int main() {
    Bola a, b, c;
    std::println("       explícito  semiimplícito     RK4");
    for (int segundo = 0; segundo <= 1000; ++segundo) {
        if (segundo == 0 || segundo == 1 || segundo == 10 || segundo == 1000)
            std::println("{:4} s {:7.4g} J{:13.2f} J{:7.2f} J", segundo, energia(a), energia(b), energia(c));
        for (int k = 0; k < 60; ++k) {
            explicito(a);
            semiimplicito(b);
            rk4(c);
        }
    }
}
