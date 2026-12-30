// Lo que tarda pasar el turno a una corutina y que vuelva.
#include <algorithm>
#include <chrono>
#include <coroutine>
#include <exception>
#include <print>
using reloj = std::chrono::steady_clock;
using nanosegundos = std::chrono::duration<double, std::nano>;

struct Numeros {
    struct promise_type {
        int valor = 0;
        Numeros get_return_object() {
            return {std::coroutine_handle<promise_type>::from_promise(*this)};
        }
        std::suspend_always initial_suspend() noexcept { return {}; }
        std::suspend_always final_suspend() noexcept { return {}; }
        std::suspend_always yield_value(int v) noexcept {
            valor = v;
            return {};
        }
        void return_void() {}
        void unhandled_exception() { std::terminate(); }
    };
    std::coroutine_handle<promise_type> marco;
    ~Numeros() { marco.destroy(); }
};

[[gnu::noipa]] Numeros pares() {
    for (int i = 0;; i += 2) co_yield i;
}

int main() {
    constexpr int vueltas = 10'000;
    auto numeros = pares();
    double mejor = 1e9;
    long suma = 0;
    // region: medir
    for (int tanda = 0; tanda < 400; tanda++) {
        auto antes = reloj::now();
        for (int i = 0; i < vueltas; i++) {
            numeros.marco.resume();
            suma += numeros.marco.promise().valor;
        }
        nanosegundos tarda = reloj::now() - antes;
        mejor = std::min(mejor, tarda.count() / vueltas);
    }
    // endregion
    std::println("una ida y vuelta: {:.1f} ns", mejor);
    if (suma < 0) std::println("no puede ser");
}
