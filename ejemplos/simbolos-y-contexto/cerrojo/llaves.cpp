#include <mutex>
#include <print>
#include <thread>

std::mutex cerrojo;

void comprobar() {
    std::jthread([] {
        bool libre = cerrojo.try_lock();
        std::println("{}", libre ? "está libre" : "está echado");
        if (libre) cerrojo.unlock();
    });
}

int main() {
    {
        std::unique_lock<std::mutex>{cerrojo};
        comprobar();
    }
    {
        std::unique_lock<std::mutex> guarda(cerrojo);
        comprobar();
    }
}
