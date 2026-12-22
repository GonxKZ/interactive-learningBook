# Lo que hace dash con su salida antes y después de crear al hijo.
strace -ff -q -q -o t -e signal=none -e trace=openat,fcntl,dup2,close,vfork,wait4 \
    dash -c 'ls > b.txt; true' > /dev/null
sed -n '/b.txt/,$p' "$(ls t.* | head -n 1)"
