// Lo que ocupa el marco de una corutina, con el trozo dentro y fuera.
#include <unistd.h>

#include <coroutine>
#include <cstdio>
#include <cstdlib>

std::size_t marco = 0;

struct Tarea {
    struct promise_type {
        Tarea get_return_object() { return {}; }
        std::suspend_never initial_suspend() { return {}; }
        std::suspend_never final_suspend() noexcept { return {}; }
        void return_void() {}
        void unhandled_exception() { std::abort(); }
        void* operator new(std::size_t n) { return std::malloc(marco = n); }
        void operator delete(void* p) { std::free(p); }
    };
};

// region: marco
Tarea dentro(int fd) {
    for (int jugadas = 0;; ++jugadas) {
        co_await std::suspend_always{};
        char trozo[256];  // no hace falta que sobreviva a la espera
        if (read(fd, trozo, sizeof trozo) <= 0) co_return;
        write(1, trozo, std::size_t(jugadas));
    }
}

char de_todos[256];  // uno para todas, porque solo se usa en el momento
Tarea fuera(int fd) {
    for (int jugadas = 0;; ++jugadas) {
        co_await std::suspend_always{};
        if (read(fd, de_todos, sizeof de_todos) <= 0) co_return;
        write(1, de_todos, std::size_t(jugadas));
    }
}
// endregion

int main() {
    dentro(0);
    std::printf("con el trozo dentro, %zu bytes\n", marco);
    fuera(0);
    std::printf("con el trozo fuera, %zu\n", marco);
}
