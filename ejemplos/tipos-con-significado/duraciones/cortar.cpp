#include <chrono>
#include <print>

using namespace std::chrono;

int main() {
    for (milliseconds t : {1500ms, 1700ms, -1500ms})
        std::println("{:>7}  cast {:>3}  floor {:>3}  round {:>3}", t,
                     duration_cast<seconds>(t), floor<seconds>(t), round<seconds>(t));
}
