#pragma once
#include <coroutine>

// Devuelve el mango tal cual, sin una clase que lo destruya.
struct promesa_de_pares;
struct mango : std::coroutine_handle<promesa_de_pares> {
    using promise_type = promesa_de_pares;
};

struct promesa_de_pares {
    int actual = 0;
    mango get_return_object() { return {std::coroutine_handle<promesa_de_pares>::from_promise(*this)}; }
    std::suspend_always initial_suspend() { return {}; }
    std::suspend_always final_suspend() noexcept { return {}; }
    std::suspend_always yield_value(int n) {
        actual = n;
        return {};
    }
    void return_void() {}
    void unhandled_exception() { throw; }
};

inline mango pares(int hasta = 1000) {
    for (int n = 0; n <= hasta; n += 2) co_yield n;
}
