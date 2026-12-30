#include <coroutine>
#include <cstdio>
#include <cstdlib>

struct generador {
    struct promise_type {
        int valor;
        generador get_return_object() { return {std::coroutine_handle<promise_type>::from_promise(*this)}; }
        std::suspend_always initial_suspend() { return {}; }
        std::suspend_always final_suspend() noexcept { return {}; }
        std::suspend_always yield_value(int v) { valor = v; return {}; }
        void return_void() {}
        void unhandled_exception() { std::abort(); }
        void *operator new(std::size_t n) {
            std::printf("un marco de %zu bytes\n", n);
            return std::malloc(n);
        }
        void operator delete(void *p) { std::free(p); }
    };
    std::coroutine_handle<promise_type> marco;
    bool sigue() { marco.resume(); return !marco.done(); }
    int valor() { return marco.promise().valor; }
};

generador cuenta() {
    for (int i = 0; i < 3; i++) co_yield i;
}

generador tabla() {
    for (int fila = 0; fila < 2; fila++) {
        generador columna = cuenta();
        while (columna.sigue()) co_yield columna.valor();
        columna.marco.destroy();
    }
}

int main() {
    generador t = tabla();
    if (t.sigue()) std::printf("parada con un %d\n", t.valor());
}
