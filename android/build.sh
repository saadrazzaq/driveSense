#!/bin/bash
# Builds DriveSense.apk. Needs: aapt, apksigner, zipalign, dalvik-exchange, libandroid-23-java, JDK 17 (Ubuntu packages), and Node for the web part.
set -e; cd "$(dirname "$0")"; unset JAVA_TOOL_OPTIONS _JAVA_OPTIONS; J=/usr/lib/jvm/java-17-openjdk-amd64/bin; A=/usr/lib/android-sdk/platforms/android-23/android.jar
rm -rf out; mkdir -p out/gen out/cls
aapt package -f -m -J out/gen -M AndroidManifest.xml -S res -I $A
$J/javac -encoding UTF-8 -nowarn -Xlint:-options -source 8 -target 8 -bootclasspath $A -d out/cls $(find src out/gen -name '*.java')
/usr/bin/dalvik-exchange --dex --min-sdk-version=21 --output=out/classes.dex out/cls
aapt package -f -M AndroidManifest.xml -S res -A ../web/www -I $A -F out/raw.apk
(cd out && aapt add raw.apk classes.dex >/dev/null)
zipalign -f 4 out/raw.apk out/aligned.apk
[ -f hamraah.keystore ] || $J/keytool -genkeypair -keystore hamraah.keystore -storetype JKS -storepass hamraah-msr -keypass hamraah-msr -alias hamraah -keyalg RSA -keysize 2048 -validity 12000 -dname "CN=Muhammad Saad Razzaq, O=MSR, C=PK" 2>/dev/null
apksigner sign --ks hamraah.keystore --ks-pass pass:hamraah-msr --key-pass pass:hamraah-msr --min-sdk-version 21 --out ../DriveSense.apk out/aligned.apk
apksigner verify --verbose --min-sdk-version 21 ../DriveSense.apk | head -4; ls -la ../DriveSense.apk
