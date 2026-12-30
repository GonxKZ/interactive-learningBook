#include <coroutine>
#include <cstdio>
#include <cstdlib>

// region: tipo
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
            std::printf("el marco pide %zu bytes\n", n);
            return std::malloc(n);
        }
        void operator delete(void *p) { std::free(p); }
    };
    std::coroutine_handle<promise_type> marco;
};
// endregion

// region: cuenta
generador cuenta(int hasta) {
    for (int i = 0; i < hasta; i++) co_yield i;
}
// endregion

int main() {
    generador g = cuenta(3);
    for (g.marco.resume(); !g.marco.done(); g.marco.resume()) std::printf("%d ", g.marco.promise().valor);
    std::puts("");
    g.marco.destroy();
}
