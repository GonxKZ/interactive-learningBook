#include <coroutine>
#include <print>

struct tarea {
    struct promise_type {
        tarea get_return_object() { return {std::coroutine_handle<promise_type>::from_promise(*this)}; }
        std::suspend_never initial_suspend() { return {}; }
        std::suspend_always final_suspend() noexcept { return {}; }
        void return_void() {}
        void unhandled_exception() { throw; }
    };
    std::coroutine_handle<promise_type> marco;
};

// region: esperable
std::coroutine_handle<> apuntada;  // a quién hay que avisar cuando llegue el dato
int dato = 0;

struct llega_un_dato {
    bool ya_esta;

    bool await_ready() const {
        std::println("  await_ready: {}", ya_esta ? "sí, no hace falta parar" : "todavía no");
        return ya_esta;
    }
    void await_suspend(std::coroutine_handle<> quien) const {
        std::println("  await_suspend: apunto a quién avisar");
        apuntada = quien;
    }
    int await_resume() const {
        std::println("  await_resume: aquí está");
        return dato;
    }
};
// endregion

// region: uso
tarea lee() {
    std::println("pido el primero");
    int primero = co_await llega_un_dato{false};
    std::println("ha llegado un {}. Pido el segundo", primero);
    int segundo = co_await llega_un_dato{true};
    std::println("ha llegado un {}", segundo);
}

int main() {
    tarea t = lee();
    std::println("(la función ha vuelto, y main hace otras cosas)");
    dato = 42;
    apuntada.resume();
    t.marco.destroy();
}
// endregion
