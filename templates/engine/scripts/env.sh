# source before any still/render (bridge-stills.mjs fails with "spawn -88" without CHROME on macOS)
export CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
# every bundle copies public/ (~1.3 GB): keep bundles on a big folder, delete them when the project is done
export REMOTION_TMP="$HOME/remotion-tmp" TMPDIR="$HOME/remotion-tmp/"
