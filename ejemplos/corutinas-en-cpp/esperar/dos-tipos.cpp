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

// region: bool
struct turno {
    bool libre;
    bool await_ready() const { return false; }
    bool await_suspend(std::coroutine_handle<>) const { return !libre; }  // con false no se para
    void await_resume() const {}
};

tarea entra(const char *quien, bool libre) {
    std::println("{} pide turno", quien);
    co_await turno{libre};
    std::println("{} entra", quien);
}

int main() {
    tarea ana = entra("Ana", true);
    tarea luis = entra("Luis", false);
    std::println("main");
    luis.marco.resume();
    ana.marco.destroy();
    luis.marco.destroy();
}
// endregion
