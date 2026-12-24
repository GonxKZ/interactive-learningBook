// La línea 14 es de include/cppcoro/task.hpp, de cppcoro, de Lewis Baker (licencia MIT).
#include <coroutine>
#include <print>

struct Tarea {
    struct promise_type;
    std::coroutine_handle<promise_type> marco;
    struct promise_type {
        std::coroutine_handle<> m_continuation;
        struct Final {
            bool await_ready() noexcept { return false; }
            template <typename PROMISE>
            std::coroutine_handle<> await_suspend(std::coroutine_handle<PROMISE> coro) noexcept {
                return coro.promise().m_continuation;
            }
            void await_resume() noexcept {}
        };
        Tarea get_return_object() { return {std::coroutine_handle<promise_type>::from_promise(*this)}; }
        std::suspend_always initial_suspend() { return {}; }
        Final final_suspend() noexcept { return {}; }
        void return_void() {}
        void unhandled_exception() {}
    };
    bool await_ready() { return false; }
    std::coroutine_handle<> await_suspend(std::coroutine_handle<> quien) {
        marco.promise().m_continuation = quien;
        return marco;
    }
    void await_resume() { marco.destroy(); }
};

Tarea hervir() { std::println("hierve el agua"); co_return; }
Tarea cocinar() {
    std::println("empieza");
    co_await hervir();
    std::println("echa la pasta");
}

int main() {
    Tarea cena = cocinar();
    cena.marco.promise().m_continuation = std::noop_coroutine();
    cena.marco.resume();
    cena.marco.destroy();
}
