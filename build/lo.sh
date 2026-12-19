export XDG_CACHE_HOME=$PWD/build/cache
mkdir -p $XDG_CACHE_HOME
$D/bin/override/soffice -env:UserInstallation=file:///tmp/lo-sii-idz --headless --convert-to pdf --outdir build "$@" > build/lo.log 2>&1
