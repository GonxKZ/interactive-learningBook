#include <coroutine>
#include <print>

// region: final
struct lista {
    struct promise_type {
        lista get_return_object() { return {}; }
        std::suspend_never initial_suspend() { return {}; }
        std::suspend_never final_suspend() noexcept { return {}; }
        void unhandled_exception() {}
        void return_value(int) {}
    };
};

lista sin_acabar() {
    co_await std::suspend_never{};
}  // aquí se acaba el cuerpo, y no hay ni co_return ni return_void
// endregion

int main() { sin_acabar(); }
