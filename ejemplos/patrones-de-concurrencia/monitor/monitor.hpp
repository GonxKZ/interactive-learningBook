#pragma once
#include <condition_variable>
#include <mutex>

// region: monitor
struct Marcador {
    int segundos, jugadas;
};

class Reloj {  // un cerrojo para todo el objeto
public:
    void pulsa(bool blancas) {
        std::unique_lock c{cerrojo_};
        turno_.wait(c, [&] { return (jugadas_ % 2 == 0) == blancas; });
        segundos_ -= 1;
        jugadas_ += 1;
        turno_.notify_all();
    }
    Marcador mira() {
        const std::lock_guard c{cerrojo_};
        return {segundos_, jugadas_};
    }

private:
    std::mutex cerrojo_;
    std::condition_variable turno_;
    int segundos_ = 0, jugadas_ = 0;
};
// endregion
