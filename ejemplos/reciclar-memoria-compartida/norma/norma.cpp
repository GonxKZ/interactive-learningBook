#include <print>
#include <version>

int main() {
    // region: norma
#if __has_include(<hazard_pointer>)
    std::println("<hazard_pointer>: está");
#else
    std::println("<hazard_pointer>: no está");
#endif
#if __has_include(<rcu>)
    std::println("<rcu>: está");
#else
    std::println("<rcu>: no está");
#endif
    // endregion
}
