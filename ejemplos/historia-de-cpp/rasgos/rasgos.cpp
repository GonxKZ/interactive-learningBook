#include <cstdio>
#include <version>

#define MIRAR(macro) std::printf("%-30s %ld\n", #macro, macro)

int main() {
    MIRAR(__cplusplus);
#ifdef __cpp_pack_indexing
    MIRAR(__cpp_pack_indexing);
#else
    std::puts("sin __cpp_pack_indexing");
#endif
#ifdef __cpp_impl_reflection
    MIRAR(__cpp_impl_reflection);
#else
    std::puts("sin __cpp_impl_reflection");
#endif
#ifdef __cpp_lib_print
    MIRAR(__cpp_lib_print);
#else
    std::puts("sin __cpp_lib_print");
#endif
}
