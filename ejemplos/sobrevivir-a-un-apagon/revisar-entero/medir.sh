export LC_ALL=C.UTF-8 E2FSPROGS_FAKE_TIME=1700000000
for mebibytes in 32 64 128 256; do
    rm -f disco.img
    mke2fs -q -t ext2 -b 4096 disco.img ${mebibytes}M
    debugfs -w -R 'setb 3000' disco.img 2> /dev/null
    strace -o traza.txt -e trace=pread64 e2fsck -fn disco.img > informe.txt 2>&1
    leido=$(awk -F= '/^pread64/ { suma += $NF } END { print int(suma / 1024) }' traza.txt)
    echo "disco de $mebibytes MiB: $(grep -c 'differences' informe.txt) error, $leido KiB leídos"
done
