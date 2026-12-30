#include <print>

struct Bola {
    double x = 1.0, v = 0.0;
};

void paso(Bola& bola, double dt) {
    bola.v += -1000.0 * bola.x * dt;
    bola.x += bola.v * dt;
}

double energia(const Bola& bola) {
    return bola.v * bola.v / 2 + 1000.0 * bola.x * bola.x / 2;
}

int main() {
    Bola una, otra;  // las dos empiezan con la misma energía
    std::println("al empezar      {:9.0f} J {:6.0f} J", energia(una), energia(otra));
    for (int i = 0; i < 600; i++) {
        double dura = i == 300 ? 0.2 : 1.0 / 60;  // un fotograma tarda 0,2 s
        paso(una, dura);
        for (int p = 0; p < (i == 300 ? 24 : 2); p++) paso(otra, 1.0 / 120);
        if (i == 299) std::println("antes del tirón {:9.0f} J {:6.0f} J", energia(una), energia(otra));
        if (i == 300) std::println("justo después   {:9.0f} J {:6.0f} J", energia(una), energia(otra));
    }
    std::println("a los 10 s      {:9.0f} J {:6.0f} J", energia(una), energia(otra));
}
