#include <array>
#include <coroutine>
#include <cstddef>
#include <print>

// region: bandeja
struct bandeja {
    alignas(std::max_align_t) std::array<std::byte, 256> sitio;
    std::size_t usado = 0;
};

struct serie {
    struct promise_type {
        int actual = 0;

        // Los parámetros de la corutina llegan detrás del tamaño.
        static void *operator new(std::size_t cuantos, bandeja &b, int) noexcept {
            std::println("  piden {} bytes y quedan {}", cuantos, b.sitio.size() - b.usado);
            if (cuantos > b.sitio.size() - b.usado) return nullptr;
            void *aqui = b.sitio.data() + b.usado;
            b.usado += (cuantos + alignof(std::max_align_t) - 1) & ~(alignof(std::max_align_t) - 1);
            return aqui;
        }
        static void operator delete(void *) noexcept {}
        static serie get_return_object_on_allocation_failure() noexcept { return {nullptr}; }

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

serie pares(bandeja &, int hasta) {
    for (int n = 0; n <= hasta; n += 2) co_yield n;
}

int main() {
    bandeja b;
    for (int cual = 1; cual <= 5; cual++) {
        serie s = pares(b, 10);
        std::println("serie {}: {}", cual, s.marco ? "ha cabido" : "no cabe");
    }
}
// endregion
