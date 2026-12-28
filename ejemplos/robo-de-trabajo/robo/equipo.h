#pragma once
#include <atomic>
#include <functional>
#include <memory>
#include <random>
#include <thread>
#include <vector>

#include "cola.h"

// region: tarea
struct Tarea {
    std::function<void()> haz;
    std::atomic<bool> hecha{false};
};
// endregion

template <template <class> class C = Cola>
class Equipo {
    struct Trabajador {
        C<Tarea> cola;
        std::minstd_rand dado;
        long robos = 0;
    };
    std::vector<std::unique_ptr<Trabajador>> todos;
    std::atomic<bool> fin{false};
    std::vector<std::jthread> hilos;
    static thread_local int numero;

    // region: roba-algo
    void roba_algo() {
        Trabajador& yo = *todos[static_cast<std::size_t>(numero)];
        const auto victima = yo.dado() % todos.size();
        Tarea* t = todos[victima]->cola.roba();
        if (t == nullptr) {
            std::this_thread::yield();
            return;
        }
        ++yo.robos;
        t->haz();
        t->hecha.store(true, release);
    }
    // endregion

public:
    explicit Equipo(int cuantos) {
        for (int n = 0; n < cuantos; ++n) {
            todos.push_back(std::make_unique<Trabajador>());
            todos.back()->dado.seed(static_cast<unsigned>(n) + 1);
        }
        for (int n = 1; n < cuantos; ++n)
            hilos.emplace_back([this, n] {
                numero = n;
                while (!fin.load(acquire)) roba_algo();
            });
    }
    ~Equipo() { fin.store(true, release); }

    // region: las-dos
    template <class F, class G>
    void las_dos(F una, G otra) {
        Trabajador& yo = *todos[static_cast<std::size_t>(numero)];
        Tarea aparte{otra};
        yo.cola.mete(&aparte);
        una();
        if (yo.cola.saca() != nullptr) {
            otra();
            return;
        }
        while (!aparte.hecha.load(acquire)) roba_algo();
    }
    // endregion

    static int quien() { return numero; }
    long robos() const {
        long total = 0;
        for (const auto& t : todos) total += t->robos;
        return total;
    }
};

template <template <class> class C>
thread_local int Equipo<C>::numero = 0;
