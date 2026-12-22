mke2fs -q -t ext2 -b 1024 grupos.img 32M
dumpe2fs grupos.img 2>/dev/null | grep -E "^Group|superblock|Inode table"
