#pragma once
#include <condition_variable>
#include <deque>
#include <future>
#include <mutex>
#include <thread>

using Posicion = std::uint64_t;

inline int puntua(Posicion p) {  // algo que tarda
    for (int i = 0; i < 1000; ++i) p = p * 6'364'136'223'846'793'005 + 1;
    return int(p >> 40) % 1000;
}

// region: activo
class Analista {
public:
    std::future<int> analiza(Posicion p) {  // quien llama vuelve enseguida
        std::packaged_task<int()> encargo{[p] { return puntua(p); }};
        std::future<int> cuando = encargo.get_future();
        {
            const std::lock_guard cerrojo{mutex_};
            encargos_.push_back(std::move(encargo));
        }
        hay_.notify_one();
        return cuando;
    }

private:
    void trabaja(std::stop_token fin) {  // en su propio hilo, de uno en uno
        for (;;) {
            std::unique_lock cerrojo{mutex_};
            hay_.wait(cerrojo, fin, [&] { return !encargos_.empty(); });
            if (fin.stop_requested()) return;
            std::packaged_task<int()> encargo = std::move(encargos_.front());
            encargos_.pop_front();
            cerrojo.unlock();
            encargo();  // y el futuro ya tiene su valor
        }
    }
    std::mutex mutex_;
    std::condition_variable_any hay_;
    std::deque<std::packaged_task<int()>> encargos_;
    std::jthread hilo_{[this](std::stop_token fin) { trabaja(fin); }};
};
// endregion
