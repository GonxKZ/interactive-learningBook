# ¿Con qué llamada crea procesos este programa?
strace -ff -q -q -o t -e signal=none -e trace=fork,vfork,clone,clone3 "$@" > /dev/null
cat t.*
