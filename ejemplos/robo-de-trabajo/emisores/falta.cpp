#include <print>
#include <version>

int main() {
#ifdef __cpp_lib_senders
    std::println("std::execution está, versión {}", __cpp_lib_senders);
#else
    std::println("GCC {}.{} no trae std::execution", __GNUC__,
                 __GNUC_MINOR__);
#endif
}
