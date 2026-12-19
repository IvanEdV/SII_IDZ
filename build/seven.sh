export D RUNTIME_NODE_MODULES=$NODE_PATH RUNTIME_PYTHON=$PY RUNTIME_NODE=$D/node/bin/node
$PY build/update.py
$D/node/bin/node build/deck.mjs >build/deck.log 2>&1 && cat build/final/seven.pptx >delivery/Presentation.pptx
head -9 build/deck.log|cut -c1-160
$PY build/docs.py && sh build/lo.sh delivery/*.docx delivery/*.pptx
$PY build/view.py Report 150 5
$PY build/view.py Presentation 355 3
