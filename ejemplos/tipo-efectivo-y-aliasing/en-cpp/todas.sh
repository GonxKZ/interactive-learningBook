tipos=(unsigned "unsigned char" std::byte "signed char" char8_t float)
for c in g++ clang++; do
    for t in "${tipos[@]}"; do
        $c -std=c++23 -O2 -DTIPO="$t" pareja.cpp -o pareja
        echo "$c, $t: $(./pareja)"
    done
done
