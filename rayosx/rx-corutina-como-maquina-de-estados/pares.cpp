#include <coroutine>

struct serie {
    struct promise_type {
        int actual = 0;
        promise_type() = default;
        serie get_return_object() noexcept { return {std::coroutine_handle<promise_type>::from_promise(*this)}; }
        std::suspend_always initial_suspend() noexcept { return {}; }
        std::suspend_always final_suspend() noexcept { return {}; }
        std::suspend_always yield_value(int n) noexcept {
            actual = n;
            return {};
        }
        void return_void() noexcept {}
        void unhandled_exception() noexcept {}
    };
    std::coroutine_handle<promise_type> marco;
};

serie pares(int hasta) {
    for (int n = 0; n <= hasta; n += 2) co_yield n;
}
