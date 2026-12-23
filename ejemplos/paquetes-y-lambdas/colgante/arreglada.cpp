#include <functional>
#include <print>
#include <vector>

int main() {
    std::vector<std::function<void()>> tareas;
    for (int i = 0; i < 3; ++i)
        tareas.push_back([i] { std::print("{} ", i); });
    for (auto& tarea : tareas) tarea();
    std::println("");
}
