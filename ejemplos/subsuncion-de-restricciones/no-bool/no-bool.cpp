#include <print>

template <typename T>
    requires (sizeof(T))
void ver(T) { std::println("algo que ocupa"); }

void ver(int) { std::println("un int"); }

int main() { ver(7); }
