#include <cstdio>

int main() {
    const char *clima = "sol";
    {
        auto informa = [&] { std::puts(clima); };
        informa();
        const char *clima = "lluvia";
        informa();
        std::puts(clima);
    }
}
