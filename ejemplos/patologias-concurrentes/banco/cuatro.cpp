// Transferencias que no se pueden quedar esperando, una por cada
// condición que se le quita al interbloqueo. Y la de la biblioteca.
#include <atomic>
#include <functional>
#include <mutex>
#include <print>
#include <thread>

struct Cuenta {
    std::mutex cerrojo;
    std::atomic<long> saldo = 1000;
};

void mueve(Cuenta& de, Cuenta& a, long cuanto) {
    de.saldo.store(de.saldo.load() - cuanto);
    a.saldo.store(a.saldo.load() + cuanto);
}

// region: espera-circular
void por_orden(Cuenta& de, Cuenta& a, long cuanto) {
    bool antes = std::less<>{}(&de, &a);
    std::lock_guard primera{antes ? de.cerrojo : a.cerrojo};
    std::lock_guard segunda{antes ? a.cerrojo : de.cerrojo};
    mueve(de, a, cuanto);
}
// endregion

// region: retener-y-esperar
std::mutex portero;

void de_una_vez(Cuenta& de, Cuenta& a, long cuanto) {
    std::unique_lock paso{portero};
    std::lock_guard primera{de.cerrojo};
    std::lock_guard segunda{a.cerrojo};
    paso.unlock();
    mueve(de, a, cuanto);
}
// endregion

// region: no-se-puede-quitar
void o_la_suelta(Cuenta& de, Cuenta& a, long cuanto) {
    for (;;) {
        std::lock_guard primera{de.cerrojo};
        std::unique_lock segunda{a.cerrojo, std::try_to_lock};
        if (segunda.owns_lock()) return mueve(de, a, cuanto);
    }
}
// endregion

// region: exclusion-mutua
void sin_cerrojos(Cuenta& de, Cuenta& a, long cuanto) {
    de.saldo.fetch_sub(cuanto);
    a.saldo.fetch_add(cuanto);
}
// endregion

// region: scoped
void con_scoped(Cuenta& de, Cuenta& a, long cuanto) {
    std::scoped_lock las_dos{de.cerrojo, a.cerrojo};
    mueve(de, a, cuanto);
}
// endregion

void prueba(const char* nombre, auto transfiere) {
    Cuenta ana, luis;
    {
        std::jthread uno{[&] {
            for (int i = 0; i < 1'000'000; i++) transfiere(ana, luis, 1);
        }};
        std::jthread otro{[&] {
            for (int i = 0; i < 1'000'000; i++) transfiere(luis, ana, 1);
        }};
    }
    std::println("{:14}{} y {}", nombre, ana.saldo.load(),
                 luis.saldo.load());
}

int main() {
    prueba("por orden", por_orden);
    prueba("de una vez", de_una_vez);
    prueba("o la suelta", o_la_suelta);
    prueba("sin cerrojos", sin_cerrojos);
    prueba("scoped_lock", con_scoped);
}
