# La función que nvcc deja en lugar del kernel, con una llamada en cada línea.
grep '^__attribute.*__device_stub' suma.cudafe1.stub.c |
    sed 's/^__attribute__((visibility("hidden"))) //; s/{/ {\n    /; s/;\([^}]\)/;\n    \1/g; s/;}/;\n}/'
