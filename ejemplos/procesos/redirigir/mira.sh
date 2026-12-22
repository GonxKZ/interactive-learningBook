# Sigue a bash con strace y enseña, proceso a proceso, solo lo que prepara la orden.
strace -ff -q -q -o t -e signal=none -e trace=pipe2,clone,openat,dup2,close,execve,wait4 \
    bash -c "$1" > /dev/null
padre=1
for f in t.*; do
    if [ $padre = 1 ]; then
        echo "bash (proceso ${f#t.})"
        sed -n '/pipe2\|clone/,$p' "$f" | grep -v 'EBADF\|ECHILD' | sed 's/^/    /; s/child_stack.*SIGCHLD,/…, SIGCHLD,/'
        padre=0
    else
        echo "su hijo (proceso ${f#t.})"
        sed '/execve/q' "$f" | sed 's/^/    /'
    fi
done
