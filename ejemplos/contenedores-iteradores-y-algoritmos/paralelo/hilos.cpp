#include <algorithm>
#include <execution>
#include <mutex>
#include <print>
#include <set>
#include <thread>
#include <vector>

int main() {
    std::vector<int> v(1'000'000, 1);
    std::mutex candado;
    std::set<std::thread::id> hilos;
    std::for_each(std::execution::par, v.begin(), v.end(), [&](int& n) {
        ++n;
        std::lock_guard cerrado(candado);
        hilos.insert(std::this_thread::get_id());
    });
    std::println("{} hilo(s)", hilos.size());
}
