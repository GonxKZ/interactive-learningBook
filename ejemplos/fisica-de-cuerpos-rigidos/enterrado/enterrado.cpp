// Una caja aparece medio metro metida en el suelo.
#include <algorithm>
#include <print>

constexpr double G = 9.8, H = 1.0 / 60, BETA = 0.2;

struct Caja {
    double y = -0.5, v = 0;  // la altura de su base, en metros
};

// region: baumgarte
void baumgarte(Caja& c) {
    c.v -= G * H;
    if (c.y <= 0) c.v = std::max(c.v, BETA * -c.y / H);
    c.y += c.v * H;
}
// endregion

// region: aparte
void aparte(Caja& c) {
    c.v -= G * H;
    double empuje = 0;
    if (c.y <= 0) {
        c.v = std::max(c.v, 0.0);
        empuje = BETA * -c.y / H;
    }
    c.y += (c.v + empuje) * H;
}
// endregion

int main() {
    Caja a, b;
    double tope_a = a.y, tope_b = b.y;
    std::println("            con Baumgarte      con velocidad aparte");
    for (int k = 0; k <= 60; ++k) {
        if (k <= 5 || k % 15 == 0)
            std::println("paso {:2}: {:7.2f} m a {:5.2f} m/s{:9.2f} m a {:5.2f} m/s", k, a.y, a.v, b.y, b.v);
        baumgarte(a);
        aparte(b);
        tope_a = std::max(tope_a, a.y);
        tope_b = std::max(tope_b, b.y);
    }
    std::println("lo más alto: {:.2f} m y {:.2f} m", tope_a, tope_b);
}
