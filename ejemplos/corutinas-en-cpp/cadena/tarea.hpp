#pragma once
#include <coroutine>
#include <exception>
#include <utility>

class tarea {
public:
    struct promise_type;
    using mango = std::coroutine_handle<promise_type>;

    // region: al-acabar
    struct al_acabar {
        bool await_ready() noexcept { return false; }
#ifdef CON_RESUME
        void await_suspend(mango yo) noexcept { yo.promise().quien_espera.resume(); }
#else
        std::coroutine_handle<> await_suspend(mango yo) noexcept { return yo.promise().quien_espera; }
#endif
        void await_resume() noexcept {}
    };
    // endregion

    // region: promesa
    struct promise_type {
        int valor = 0;
        std::coroutine_handle<> quien_espera = std::noop_coroutine();

        tarea get_return_object() { return tarea{mango::from_promise(*this)}; }
        std::suspend_always initial_suspend() noexcept { return {}; }
        al_acabar final_suspend() noexcept { return {}; }
        void return_value(int v) { valor = v; }
        void unhandled_exception() { std::terminate(); }
    };
    // endregion

    tarea(tarea &&otra) noexcept : marco(std::exchange(otra.marco, nullptr)) {}
    ~tarea() {
        if (marco) marco.destroy();
    }

    // region: esperar
    bool await_ready() { return false; }

#ifdef CON_RESUME
    void await_suspend(std::coroutine_handle<> quien) {
        marco.promise().quien_espera = quien;
        marco.resume();
    }
#else
    std::coroutine_handle<> await_suspend(std::coroutine_handle<> quien) {
        marco.promise().quien_espera = quien;
        return marco;
    }
#endif

    int await_resume() { return marco.promise().valor; }
    // endregion

    int espera_aqui() {
        marco.resume();
        return marco.promise().valor;
    }

private:
    explicit tarea(mango m) : marco(m) {}
    mango marco;
};
