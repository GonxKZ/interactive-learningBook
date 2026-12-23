// Lo que hacen las dos llamadas, sin ningún cerrojo encima.
#include <atomic>
#include <cerrno>
#include <chrono>
#include <climits>
#include <linux/futex.h>
#include <print>
#include <sys/syscall.h>
#include <thread>
#include <unistd.h>
#include <vector>

std::atomic<int> palabra = 7;

// region: llamadas
long duerme_si_vale(int esperado) {
    return syscall(SYS_futex, &palabra, FUTEX_WAIT_PRIVATE, esperado,
                   nullptr);
}
long despierta(int cuantos) {
    return syscall(SYS_futex, &palabra, FUTEX_WAKE_PRIVATE, cuantos);
}
// endregion

int main() {
    if (duerme_si_vale(5) == -1 && errno == EAGAIN)
        std::println("vale 7 y no 5: no se duerme");
    std::vector<std::jthread> tres;
    for (int i = 0; i < 3; i++)
        tres.emplace_back([] { duerme_si_vale(7); });
    std::this_thread::sleep_for(std::chrono::milliseconds(500));
    std::println("despertar a 2: {}", despierta(2));
    std::println("despertar a todos: {}", despierta(INT_MAX));
    std::println("despertar a todos: {}", despierta(INT_MAX));
    std::println("la palabra vale {}", palabra.load());
}
