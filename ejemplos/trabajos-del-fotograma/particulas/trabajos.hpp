// Un sistema de trabajos con fibras, pequeño y entero.
#pragma once

#include <algorithm>
#include <array>
#include <atomic>
#include <cstddef>
#include <deque>
#include <functional>
#include <latch>
#include <memory>
#include <mutex>
#include <optional>
#include <print>
#include <thread>
#include <vector>

extern "C" void cambia(void** guarda, void* sigue);  // cambia.S

// region: trabajo
struct Contador {
    std::atomic<int> quedan{0};
};

struct Trabajo {
    std::function<void()> hacer;
    Contador* avisa = nullptr;  // al acabar, le resta uno
};
// endregion

// region: fibra
struct Fibra {
    int numero;
    std::unique_ptr<std::byte[]> pila;
    void* cima;                  // dónde ha dejado sus registros
    Contador* espera = nullptr;  // lo que tiene que llegar a cero
};
// endregion

// region: cerrojo
// Gira hasta que lo consigue, sin decirle nada al sistema operativo.
class Cerrojo {
public:
    void lock() {
        while (cogido.test_and_set(std::memory_order_acquire))
            while (cogido.test(std::memory_order_relaxed))
                __builtin_ia32_pause();
    }
    void unlock() { cogido.clear(std::memory_order_release); }

private:
    std::atomic_flag cogido;
};
// endregion

enum Prioridad { alta, normal, baja };

class Sistema {
public:
    Sistema(int hilos, int fibras, std::size_t bytes = 64 * 1024) : hilos{hilos} {
        for (int i = 0; i < fibras; ++i) todas.push_back(nueva(i + 1, bytes));
        for (Fibra& f : todas) libres.push_back(&f);
    }

    // region: lanzar
    void lanzar(std::vector<Trabajo> trabajos, Contador& c,
                Prioridad p = normal) {
        c.quedan += static_cast<int>(trabajos.size());
        std::lock_guard guarda{cerrojo};
        for (Trabajo& t : trabajos) {
            t.avisa = &c;
            colas[p].push_back(std::move(t));
        }
    }
    // endregion

    // region: esperar
    void esperar(Contador& c) {
        if (c.quedan == 0) return;
        pasar_a(libre(), &c);
    }
    // endregion

    // Pone a trabajar a los hilos y vuelve cuando acaba el primer trabajo.
    // Lo que otros hayan lanzado sin esperarlo se queda sin hacer.
    void correr(std::function<void()> primero) {
        Contador c;
        fin = &c;
        acabado = false;
        lanzar({{std::move(primero)}}, c, alta);
        std::latch todos{hilos};
        std::vector<std::jthread> equipo;
        for (int h = 0; h < hilos; ++h)
            equipo.emplace_back([&, h] { entrar(h, todos); });
    }

    int fibra_actual() { return este_hilo().fibra->numero; }
    int hilo_actual() { return este_hilo().numero; }
    int mas_fibras_a_la_vez() const { return maximo; }
    int esperando() {
        std::lock_guard guarda{cerrojo};
        return static_cast<int>(en_espera.size());
    }

private:
    struct Hilo {
        Sistema* sistema = nullptr;
        int numero = 0;
        void* cima = nullptr;     // la pila con la que nació el hilo
        Fibra* fibra = nullptr;   // la que corre ahora
        Fibra* dejada = nullptr;  // la que corría hasta hace un momento
    };

    // Con noinline no basta. GCC ve que siempre da la misma dirección y se
    // ahorra llamadas, también de un lado a otro de un cambio de hilo.
    [[gnu::noipa]] static Hilo& este_hilo() {
        static thread_local Hilo hilo;
        return hilo;
    }

    // region: bucle
    // Lo que ejecuta cada fibra.
    void bucle() {
        guardar_la_dejada();
        for (;;) {
            if (acabado) {
                cambia(&este_hilo().fibra->cima, este_hilo().cima);
                guardar_la_dejada();
            } else if (Fibra* f = despertada()) {
                pasar_a(f, nullptr);
            } else if (std::optional<Trabajo> t = siguiente()) {
                t->hacer();
                t->hacer = nullptr;  // lo que guardara, antes de avisar
                const int quedan = --t->avisa->quedan;
                if (quedan == 0 && t->avisa == fin) acabado = true;
            } else {
                __builtin_ia32_pause();
            }
        }
    }
    // endregion

    // region: pasar
    void pasar_a(Fibra* otra, Contador* c) {
        Hilo& h = este_hilo();
        Fibra* esta = h.fibra;
        esta->espera = c;
        h.dejada = esta;
        h.fibra = otra;
        cambia(&esta->cima, otra->cima);
        guardar_la_dejada();  // aquí ya se ha vuelto, quizá en otro hilo
    }

    // Hasta que no se está en otra pila, nadie puede coger la de antes.
    void guardar_la_dejada() {
        Hilo& h = este_hilo();
        if (!h.dejada) return;
        std::lock_guard guarda{cerrojo};
        (h.dejada->espera ? en_espera : libres).push_back(h.dejada);
        h.dejada = nullptr;
    }
    // endregion

    // region: despertada
    Fibra* despertada() {
        std::lock_guard guarda{cerrojo};
        auto lista = [](Fibra* f) { return f->espera->quedan == 0; };
        auto f = std::ranges::find_if(en_espera, lista);
        if (f == en_espera.end()) return nullptr;
        Fibra* sale = *f;
        en_espera.erase(f);
        return sale;
    }
    // endregion

    std::optional<Trabajo> siguiente() {
        std::lock_guard guarda{cerrojo};
        for (std::deque<Trabajo>& cola : colas)
            if (!cola.empty()) {
                Trabajo t = std::move(cola.front());
                cola.pop_front();
                return t;
            }
        return std::nullopt;
    }

    Fibra* libre() {
        std::lock_guard guarda{cerrojo};
        if (libres.empty()) {
            std::println("no quedan fibras: las {} están ocupadas", todas.size());
            std::exit(0);
        }
        Fibra* f = libres.front();
        libres.pop_front();
        maximo = std::max(maximo, static_cast<int>(todas.size() - libres.size()));
        return f;
    }

    void entrar(int numero, std::latch& todos) {
        Hilo& h = este_hilo();
        h = {.sistema = this, .numero = numero + 1, .fibra = libre()};
        todos.arrive_and_wait();
        cambia(&h.cima, h.fibra->cima);
        // Se ha acabado. La fibra con la que termina este hilo queda libre.
        std::lock_guard guarda{cerrojo};
        libres.push_back(este_hilo().fibra);
    }

    static void empezar() { este_hilo().sistema->bucle(); }

    // region: nueva
    // Una pila que parece la de alguien que ya hubiera llamado a cambia.
    static Fibra nueva(int numero, std::size_t bytes) {
        Fibra f{numero, std::make_unique<std::byte[]>(bytes), nullptr};
        void** p = reinterpret_cast<void**>(f.pila.get() + bytes);
        *--p = nullptr;  // relleno, para que quede alineada
        *--p = reinterpret_cast<void*>(empezar);
        for (int i = 0; i < 6; ++i) *--p = nullptr;  // los seis registros
        f.cima = p;
        return f;
    }
    // endregion

    int hilos;
    Contador* fin = nullptr;
    std::atomic<bool> acabado{false};
    Cerrojo cerrojo;
    std::array<std::deque<Trabajo>, 3> colas;  // de más a menos prisa
    std::vector<Fibra> todas;
    std::deque<Fibra*> libres;
    std::deque<Fibra*> en_espera;
    int maximo = 0;
};
