#include <coroutine>
#include <cstdio>
#include <cstdlib>
#include <initializer_list>

struct tarea {
    struct promise_type {
        tarea get_return_object() { return {std::coroutine_handle<promise_type>::from_promise(*this)}; }
        std::suspend_always initial_suspend() { return {}; }
        std::suspend_always final_suspend() noexcept { return {}; }
        void return_void() {}
        void unhandled_exception() { std::abort(); }
        void *operator new(std::size_t n) {
            std::printf("%zu bytes\n", n);
            return std::malloc(n);
        }
        void operator delete(void *p) { std::free(p); }
    };
    std::coroutine_handle<promise_type> marco;
};

// region: vivas
[[gnu::noinline]] int rellena_y_suma(char *datos) {
    int suma = 0;
    for (int i = 0; i < 1000; i++) suma += datos[i] = 7;
    return suma;
}

[[gnu::noinline]] tarea suelta() {
    int suma;
    {
        char datos[1000];
        suma = rellena_y_suma(datos);
    }                                    // aquí se acaba `datos`
    co_await std::suspend_always{};
    std::printf("suman %d\n", suma);
}

[[gnu::noinline]] tarea sin_soltar() {
    char datos[1000];
    int suma = rellena_y_suma(datos);
    co_await std::suspend_always{};      // `datos` no se usa más, y sigue en su ámbito
    std::printf("suman %d\n", suma);
}

[[gnu::noinline]] tarea usa_despues() {
    char datos[1000];
    rellena_y_suma(datos);
    co_await std::suspend_always{};
    std::printf("el último es %d\n", datos[999]);
}
// endregion

int main() {
    for (auto funcion : {suelta, sin_soltar, usa_despues}) {
        tarea t = funcion();
        t.marco.resume();
        t.marco.resume();
        t.marco.destroy();
    }
}
