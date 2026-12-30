// Dos hilos se pasan dinero entre dos cuentas, cada uno en un sentido.
#include <mutex>
#include <print>
#include <thread>

struct Cuenta {
    std::mutex cerrojo;
    long saldo = 1000;
};

// region: transfiere
void transfiere(Cuenta& de, Cuenta& a, long cuanto) {
    std::lock_guard primera{de.cerrojo};
    std::lock_guard segunda{a.cerrojo};
    de.saldo -= cuanto;
    a.saldo += cuanto;
}
// endregion

// region: hilos
int main() {
    Cuenta ana, luis;
    {
        std::jthread uno{[&] {
            for (int i = 0; i < 1'000'000; i++) transfiere(ana, luis, 1);
        }};
        std::jthread otro{[&] {
            for (int i = 0; i < 1'000'000; i++) transfiere(luis, ana, 1);
        }};
    }
    std::println("{} y {}", ana.saldo, luis.saldo);
}
// endregion
