#pragma once
#include <atomic>
#include <condition_variable>
#include <cstdint>
#include <deque>
#include <mutex>
#include <thread>
#include <utility>
#include <vector>

struct Partida;

// region: actor
struct Mensaje {
    Mensaje* siguiente;
    std::uint32_t jugada;
};
using Conducta = void (*)(Partida&, const Mensaje&);

struct Partida {  // un actor
    std::atomic<Mensaje*> buzon = nullptr;
    Conducta conducta;  // qué hará con el próximo mensaje
    std::uint32_t jugadas = 0, rechazadas = 0;
};
// endregion

// region: conductas
constexpr std::uint32_t MATE = 0;

inline void terminada(Partida& p, const Mensaje&) { ++p.rechazadas; }

inline void jugando(Partida& p, const Mensaje& m) {
    ++p.jugadas;
    if (m.jugada == MATE) p.conducta = terminada;  // y ya es otra cosa
}
// endregion

// Unos pocos hilos para todos los actores. En la cola están los que tienen
// algo en el buzón, y cada uno está como mucho una vez.
class Reparto {
public:
    explicit Reparto(int hilos) {
        for (int i = 0; i < hilos; ++i)
            hilos_.emplace_back([this](std::stop_token fin) { gira(fin); });
    }
    // region: envia
    void envia(Partida& a, std::uint32_t jugada) {
        auto* m = new Mensaje{nullptr, jugada};
        Mensaje* antes = a.buzon.load();
        do {
            m->siguiente = antes == TURNO ? nullptr : antes;
        } while (!a.buzon.compare_exchange_weak(antes, m));
        if (antes == nullptr) apunta(a);  // estaba parado
    }
    // endregion

private:
    // region: atiende
    void atiende(Partida& a) {  // un solo hilo a la vez con cada actor
        for (;;) {
            Mensaje* pila = a.buzon.exchange(TURNO);
            if (pila == TURNO) {
                Mensaje* vacio = TURNO;
                if (a.buzon.compare_exchange_strong(vacio, nullptr)) return;
                continue;
            }
            Mensaje* cola = nullptr;  // el último en llegar está arriba
            while (pila != nullptr) {
                Mensaje* m = std::exchange(pila, pila->siguiente);
                m->siguiente = std::exchange(cola, m);
            }
            while (cola != nullptr) {
                a.conducta(a, *cola);
                delete std::exchange(cola, cola->siguiente);
            }
        }
    }
    // endregion
    void apunta(Partida& a) {
        {
            const std::lock_guard c{mutex_};
            con_algo_.push_back(&a);
        }
        hay_.notify_one();
    }
    void gira(std::stop_token fin) {
        for (;;) {
            std::unique_lock c{mutex_};
            if (!hay_.wait(c, fin, [&] { return !con_algo_.empty(); })) return;
            Partida* a = con_algo_.front();
            con_algo_.pop_front();
            c.unlock();
            atiende(*a);
        }
    }
    static inline Mensaje turno_{};
    static constexpr Mensaje* TURNO = &turno_;  // lo está atendiendo alguien
    std::mutex mutex_;
    std::condition_variable_any hay_;
    std::deque<Partida*> con_algo_;
    std::vector<std::jthread> hilos_;
};
