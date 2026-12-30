lista=/usr/include/x86_64-linux-gnu/asm/unistd_64.h
echo "$(grep -c '^#define __NR_' $lista) llamadas en $(basename $lista)"
