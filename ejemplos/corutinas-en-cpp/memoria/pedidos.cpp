#include <coroutine>
#include <cstdio>
#include <cstdlib>
#include <new>
#include <utility>

static int pedidos = 0;
static std::size_t bytes = 0;

void *operator new(std::size_t cuantos) {
    pedidos++;
    bytes += cuantos;
    if (void *sitio = std::malloc(cuantos)) return sitio;
    throw std::bad_alloc{};
}
void operator delete(void *sitio) noexcept { std::free(sitio); }
void operator delete(void *sitio, std::size_t) noexcept { std::free(sitio); }

class generador {
public:
    struct promise_type {
        int actual = 0;
        generador get_return_object() noexcept { return generador{std::coroutine_handle<promise_type>::from_promise(*this)}; }
        std::suspend_always initial_suspend() noexcept { return {}; }
        std::suspend_always final_suspend() noexcept { return {}; }
        std::suspend_always yield_value(int n) noexcept {
            actual = n;
            return {};
        }
        void return_void() noexcept {}
        void unhandled_exception() noexcept { std::abort(); }
    };
    generador(generador &&otro) noexcept : marco(std::exchange(otro.marco, nullptr)) {}
    ~generador() {
        if (marco) marco.destroy();
    }
    bool siguiente() {
        marco.resume();
        return !marco.done();
    }
    int valor() const { return marco.promise().actual; }

private:
    explicit generador(std::coroutine_handle<promise_type> m) : marco(m) {}
    std::coroutine_handle<promise_type> marco;
};

// region: medir
generador pares(int hasta) {
    for (int n = 0; n <= hasta; n += 2) co_yield n;
}

int suma_pares(int hasta) {
    int suma = 0;
    for (auto lista = pares(hasta); lista.siguiente();) suma += lista.valor();
    return suma;
}

int main() {
    int total = 0;
    for (int vuelta = 0; vuelta < 1000; vuelta++) total += suma_pares(10);
    std::printf("suma %d, %d peticiones, %zu bytes cada una\n", total, pedidos, pedidos == 0 ? 0 : bytes / static_cast<std::size_t>(pedidos));
}
// endregion
