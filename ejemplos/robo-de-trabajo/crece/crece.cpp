#include <atomic>
#include <cstdint>
#include <memory>
#include <print>
#include <thread>
#include <vector>

using enum std::memory_order;

// region: crece
template <class T>
class Cola {
    struct Anillo {
        std::int64_t sitios;
        std::vector<std::atomic<T*>> casillas;
        explicit Anillo(std::int64_t s)
            : sitios(s), casillas(static_cast<std::size_t>(s)) {}
        std::atomic<T*>& en(std::int64_t k) {
            return casillas[static_cast<std::size_t>(k % sitios)];
        }
    };
    std::atomic<std::int64_t> arriba{0}, abajo{0};
    std::vector<std::unique_ptr<Anillo>> todos;  // solo la toca el dueño
    std::atomic<Anillo*> actual;

    Anillo* crece(Anillo* viejo, std::int64_t a, std::int64_t b) {
        todos.push_back(std::make_unique<Anillo>(2 * viejo->sitios));
        Anillo* nuevo = todos.back().get();
        for (auto k = a; k < b; ++k)
            nuevo->en(k).store(viejo->en(k).load(relaxed), relaxed);
        actual.store(nuevo, release);
        return nuevo;
    }

public:
    Cola() {
        todos.push_back(std::make_unique<Anillo>(4));
        actual = todos.back().get();
    }
    void mete(T* dato) {
        const auto b = abajo.load(relaxed);
        const auto a = arriba.load(acquire);
        Anillo* anillo = actual.load(relaxed);
        if (b - a >= anillo->sitios) anillo = crece(anillo, a, b);
        anillo->en(b).store(dato, relaxed);
        std::atomic_thread_fence(release);
        abajo.store(b + 1, relaxed);
    }
    // endregion
    T* saca() {
        const auto b = abajo.load(relaxed) - 1;
        Anillo* anillo = actual.load(relaxed);
        abajo.store(b, relaxed);
        std::atomic_thread_fence(seq_cst);
        auto a = arriba.load(relaxed);
        if (a > b) {
            abajo.store(b + 1, relaxed);
            return nullptr;
        }
        T* dato = anillo->en(b).load(relaxed);
        if (a < b) return dato;
        if (!arriba.compare_exchange_strong(a, a + 1, seq_cst, relaxed))
            dato = nullptr;
        abajo.store(b + 1, relaxed);
        return dato;
    }
    // region: roba
    T* roba() {
        auto a = arriba.load(acquire);
        std::atomic_thread_fence(seq_cst);
        const auto b = abajo.load(acquire);
        if (a >= b) return nullptr;
        Anillo* anillo = actual.load(acquire);
        T* dato = anillo->en(a).load(relaxed);
        if (!arriba.compare_exchange_strong(a, a + 1, seq_cst, relaxed))
            return nullptr;
        return dato;
    }
    // endregion
    std::int64_t sitios() const { return todos.back()->sitios; }
};

int main() {
    constexpr std::size_t cuantas = 3'000'000;
    std::vector<std::atomic<int>> veces(cuantas);
    Cola<std::atomic<int>> cola;
    std::atomic<bool> fin{false};
    std::vector<std::jthread> ladrones;
    for (int k = 0; k < 3; ++k)
        ladrones.emplace_back([&] {
            while (!fin)
                if (auto* v = cola.roba()) ++*v;
        });
    for (std::size_t n = 0; n < cuantas; ++n) {
        cola.mete(&veces[n]);
        if (n % 3 == 2)
            if (auto* v = cola.saca()) ++*v;
    }
    while (auto* v = cola.saca()) ++*v;
    fin = true;
    ladrones.clear();
    std::size_t bien = 0;
    for (const auto& v : veces) bien += v == 1;
    std::println("hechas una vez {} de {}", bien, cuantas);
    std::println("la cola ha acabado con {} casillas", cola.sitios());
}
