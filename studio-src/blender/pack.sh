# models -> one glb: 512px textures (pan 1024), ETC1S KTX2, Draco
cd /home/user/w; export PATH=$PATH:$PWD/ktx/KTX-Software-4.4.2-Linux-x86_64/bin LD_LIBRARY_PATH=$PWD/ktx/KTX-Software-4.4.2-Linux-x86_64/lib; G="node t/node_modules/@gltf-transform/cli/bin/cli.js"; mkdir -p g; rm -f g/*
for f in bake/*.glb; do n=$(basename $f .glb); s=512; [ $n = pan ] && s=1024; $G resize $f g/$n.glb --width $s --height $s >/dev/null; done
$G merge g/*.glb g/_all.glb --merge-scenes >/dev/null; $G dedup g/_all.glb g/_all.glb >/dev/null; $G weld g/_all.glb g/_all.glb >/dev/null
$G etc1s g/_all.glb g/_k.glb --quality 200 --compression 4 2>&1 | grep -iE 'error|warn'; $G draco g/_k.glb /home/user/udddipandatta-web.github.io/studio/3d/toss.glb >/dev/null; ls -la g/_*.glb /home/user/udddipandatta-web.github.io/studio/3d/toss.glb
