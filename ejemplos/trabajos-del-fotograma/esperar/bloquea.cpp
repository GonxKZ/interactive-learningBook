#include <atomic>
#include <barrier>
#include <condition_variable>
#include <deque>
#include <functional>
#include <mutex>
#include <print>
#include <thread>
#include <vector>

// Un grupo de hilos corriente. Quien espera a un trabajo duerme su hilo.
class Grupo {
public:
    void lanzar(std::function<void()> trabajo) {
        std::lock_guard guarda{cerrojo};
        cola.push_back(std::move(trabajo));
        algo.notify_all();
    }

    // region: esperar
    // Duerme hasta que `quedan` llegue a cero. Devuelve falso si no puede
    // llegar nunca, porque ya no hay ningún hilo despierto que lo haga.
    bool esperar(int& quedan) {
        std::unique_lock guarda{cerrojo};
        ++dormidos;
        if (dormidos == hilos && !cola.empty()) sin_salida = true;
        algo.notify_all();
        algo.wait(guarda, [&] { return quedan == 0 || sin_salida; });
        --dormidos;
        return quedan == 0;
    }
    // endregion

    void acabar_uno(int& quedan) {
        std::lock_guard guarda{cerrojo};
        --quedan;
        algo.notify_all();
    }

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
        int quedan = 2;
        for (int i = 0; i < 2; ++i)
            g.lanzar([&] {
                ++hechos;
                g.acabar_uno(quedan);
            });
        if (!g.esperar(quedan)) ++atascados;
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
