The place in the background, as code. Not part of the website build.

1. `gcc -O3 -march=native -ffast-math -fopenmp scene.c -o scene -lm`
2. `OUT=1.26 bash draw.sh 2 6 out tall; OUT=1.2 bash draw.sh 2 6 out wide` (needs numpy, opencv-python)
   renders each drawing by night and by day, about five minutes apiece, as PNG.
3. Save them as WebP in `public/images/scene/`.

scene.c is the place and its light; grade.py is the air, the glow and the colours, and lets the grass thin out into the page.
shapes.py prints the outlines of the great masses that src/components/Scene.astro draws until the pictures have arrived.
`wide` and `tall` are two compositions: see sceneB() in scene.c.
