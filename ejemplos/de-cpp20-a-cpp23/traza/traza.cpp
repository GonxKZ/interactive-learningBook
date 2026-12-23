#include <print>
#include <stacktrace>

// region: traza
[[gnu::noinline]] void lee_nota() {
    for (const auto &nivel : std::stacktrace::current())
        if (nivel.description().starts_with("lee_") || nivel.description().starts_with("main"))
            std::println("{}, línea {}", nivel.description(), nivel.source_line());
}

[[gnu::noinline]] void lee_archivo() {
    lee_nota();
    std::println("archivo leído");
}

int main() { lee_archivo(); }
// endregion
