#include <print>
#include <utility>

struct Tarea {
    void operator()() & { std::println("se puede repetir"); }
    void operator()() && { std::println("última vez"); }
};

template <typename F>
void llamar(F&& f) {
    std::forward<F>(f)();
}

int main() {
    Tarea tarea;
    llamar(tarea);
    llamar(std::move(tarea));
}
