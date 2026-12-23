#include <atomic>
#include <barrier>
#include <condition_variable>
#include <deque>
#include <functional>
#include <mutex>
#include <print>
#include <thread>
#include <vector>

// Lo que espera un trabajo: cuántos faltan y si ya se ha dormido por ellos.
struct Espera {
    int quedan;
    bool dormido = false;
};

// Un grupo de hilos corriente. Quien espera a un trabajo duerme su hilo.
class Grupo {
public:
    void lanzar(std::function<void()> trabajo) {
        std::lock_guard guarda{cerrojo};
        cola.push_back(std::move(trabajo));
        algo.notify_all();
    }

    // region: esperar
    // Duerme hasta que no quede ninguno. Devuelve falso si eso no puede
    // pasar, porque todos los hilos están dormidos esperando a alguien.
    bool esperar(Espera& e) {
        std::unique_lock guarda{cerrojo};
        if (e.quedan == 0) return true;
        e.dormido = true;
        if (++dormidos == hilos) sin_salida = true;
        algo.notify_all();
        algo.wait(guarda, [&] { return e.quedan == 0 || sin_salida; });
        return e.quedan == 0;
    }

    void acabar_uno(Espera& e) {
        std::lock_guard guarda{cerrojo};
        if (--e.quedan > 0) return;
        if (e.dormido) --dormidos;  // desde ahora ya puede seguir
        algo.notify_all();
    }
    // endregion

    void trabajar(const std::atomic<bool>& fin) {
        for (;;) {
            std::unique_lock guarda{cerrojo};
            algo.wait(guarda, [&] { return !cola.empty() || fin || sin_salida; });
            if (fin || sin_salida) return;
            std::function<void()> trabajo = std::move(cola.front());
            cola.pop_front();
            guarda.unlock();
            trabajo();
        }
    }

    void despertar() { algo.notify_all(); }
    std::size_t en_cola() const { return cola.size(); }

    explicit Grupo(int hilos) : hilos{hilos} {}

private:
    int hilos, dormidos = 0;
    bool sin_salida = false;
    std::mutex cerrojo;
    std::condition_variable algo;
    std::deque<std::function<void()>> cola;
};

void probar(int hilos, int padres) {
    Grupo g{hilos};
    std::atomic<int> hechos = 0, acabados = 0, atascados = 0;
    std::atomic<bool> fin = false;
    std::barrier a_la_vez{padres};
    // region: padre
    auto padre = [&] {
        a_la_vez.arrive_and_wait();  // todos empiezan juntos
        Espera dos{2};
        for (int i = 0; i < 2; ++i)
            g.lanzar([&] {
                ++hechos;
                g.acabar_uno(dos);
            });
        if (!g.esperar(dos)) ++atascados;
        if (++acabados == padres) fin = true, g.despertar();
    };
    // endregion
    for (int i = 0; i < padres; ++i) g.lanzar(padre);
    {
        std::vector<std::jthread> equipo;
        for (int h = 0; h < hilos; ++h) equipo.emplace_back([&] { g.trabajar(fin); });
    }
    std::print("{} hilos, {} trabajos que esperan: ", hilos, padres);
    if (atascados == 0)
        std::println("{} hijos hechos", hechos.load());
    else
        std::println("{} hilos dormidos y {} hijos en la cola", atascados.load(),
                     g.en_cola());
}

int main() {
    for (int padres : {1, 5, 6}) probar(6, padres);
}
