// Dos cerrojos que cuentan lo que les piden, para ver qué hace
// scoped_lock cuando el segundo está cogido.
#include <chrono>
#include <mutex>
#include <print>
#include <thread>

// region: espia
struct Espia {
    const char* nombre;
    bool habla = false;
    std::mutex dentro = {};

    void lock() {
        if (habla) std::println("{}.lock()", nombre);
        dentro.lock();
    }
    bool try_lock() {
        bool cogido = dentro.try_lock();
        if (habla) std::println("{}.try_lock(): {}", nombre, cogido);
        return cogido;
    }
    void unlock() {
        if (habla) std::println("{}.unlock()", nombre);
        dentro.unlock();
    }
};
// endregion

int main() {
    Espia a{"a"}, b{"b"};
    // region: cogido
    b.lock();
    a.habla = b.habla = true;
    std::jthread otro{[&] {
        std::scoped_lock los_dos{a, b};
        std::println("los dos");
    }};
    std::this_thread::sleep_for(std::chrono::milliseconds(100));
    b.dentro.unlock();
    // endregion
}
