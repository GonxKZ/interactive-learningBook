#include <coroutine>
#include <print>

// region: tipo
struct aviso {
    const char *texto;
    ~aviso() { std::println("  se destruye {}", texto); }
};

struct contador {
    struct promise_type {
        aviso promesa{"la promesa"};
        int actual = 0;
        promise_type() { std::println("  se crea la promesa"); }
        contador get_return_object() {
            std::println("  get_return_object");
            return {std::coroutine_handle<promise_type>::from_promise(*this)};
        }
#ifdef EMPEZAR_YA
        std::suspend_never initial_suspend() {
#else
        std::suspend_always initial_suspend() {
#endif
            std::println("  initial_suspend");
            return {};
        }
        std::suspend_always final_suspend() noexcept {
            std::println("  final_suspend");
            return {};
        }
        std::suspend_always yield_value(int n) {
            std::println("  yield_value({})", n);
            actual = n;
            return {};
        }
        void return_void() { std::println("  return_void"); }
        void unhandled_exception() {}
    };
    std::coroutine_handle<promise_type> marco;
};
// endregion

// region: cuerpo
contador dos_numeros() {
    aviso local{"la variable local"};
    co_yield 10;
    co_yield 20;
}

int main() {
    std::println("se la llama");
    contador c = dos_numeros();
    while (!c.marco.done()) {
        std::println("resume");
        c.marco.resume();
    }
    std::println("destroy");
    c.marco.destroy();
}
// endregion
