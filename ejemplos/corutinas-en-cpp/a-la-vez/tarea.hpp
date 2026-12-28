#pragma once
#include <coroutine>
#include <exception>
#include <optional>
#include <utility>

// region: promesa
template <class T>
class tarea {
public:
    struct promise_type;
    using mango = std::coroutine_handle<promise_type>;

    struct al_acabar {
        bool await_ready() noexcept { return false; }
        std::coroutine_handle<> await_suspend(mango yo) noexcept { return yo.promise().quien_espera; }
        void await_resume() noexcept {}
    };

    struct promise_type {
        std::optional<T> valor;
        std::exception_ptr fallo;
        std::coroutine_handle<> quien_espera = std::noop_coroutine();

        tarea get_return_object() { return tarea{mango::from_promise(*this)}; }
        std::suspend_always initial_suspend() noexcept { return {}; }
        al_acabar final_suspend() noexcept { return {}; }
        void return_value(T v) { valor = std::move(v); }
        void unhandled_exception() noexcept { fallo = std::current_exception(); }
    };
    // endregion

    // region: esperar
    bool await_ready() const noexcept { return false; }
    std::coroutine_handle<> await_suspend(std::coroutine_handle<> quien) noexcept {
        marco.promise().quien_espera = quien;
        return marco;
    }
    T await_resume() {
        if (marco.promise().fallo) std::rethrow_exception(marco.promise().fallo);
        return std::move(*marco.promise().valor);
    }
    // endregion

    tarea(tarea &&otra) noexcept : marco(std::exchange(otra.marco, nullptr)) {}
    ~tarea() {
        if (marco) marco.destroy();
    }
    void empieza() { marco.resume(); }

private:
    explicit tarea(mango m) : marco(m) {}
    mango marco;
};
