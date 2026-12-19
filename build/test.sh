TS_PATH=/tmp/sii-typescript-5.9.3/package node build.cjs && node build/test.cjs >build/test.log 2>&1
tail -15 build/test.log
