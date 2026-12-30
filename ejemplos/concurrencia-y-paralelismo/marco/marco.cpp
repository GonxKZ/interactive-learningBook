// Tres generadores y lo que pide cada uno para guardar su estado.
#include <algorithm>
#include <chrono>
#include <coroutine>
#include <cstdlib>
#include <print>

// region: generador
struct Numeros {
    struct promise_type {
        int valor = 0;
        static void* operator new(std::size_t bytes) {
            std::println("  pide {} bytes", bytes);
            return std::malloc(bytes);
        }
        static void operator delete(void* p) { std::free(p); }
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
    int siguiente() {
        marco.resume();
        return marco.promise().valor;
    }
    ~Numeros() { marco.destroy(); }
};
// endregion

// region: tres
[[gnu::noinline]] Numeros pares() {
    for (int i = 0;; i += 2) co_yield i;
}

[[gnu::noinline]] Numeros con_tabla() {
    int tabla[256];
    for (int i = 0; i < 256; i++) tabla[i] = 2 * i;
    for (int i = 0;; i = (i + 1) % 256) co_yield tabla[i];
}

[[gnu::noinline]] Numeros con_tabla_de_paso() {
    int base = 0;
    {
        int tabla[256];
        for (int i = 0; i < 256; i++) tabla[i] = std::rand() % 2;
        for (int t : tabla) base += t;
    }
    for (int i = 0;; i += 2) co_yield base + i;
}
// endregion

int main() {
    std::println("pares:");
    auto uno = pares();
    std::println("con_tabla:");
    auto dos = con_tabla();
    std::println("con_tabla_de_paso:");
    auto tres = con_tabla_de_paso();
    for (int i = 0; i < 3; i++) std::print("{} ", uno.siguiente());
    std::println("");
    dos.siguiente();
    tres.siguiente();
}
