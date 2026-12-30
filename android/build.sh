#!/bin/bash
# Builds DriveSense.apk for the Raize and DriveSense-Cars.apk for all other cars from the same source. Needs: aapt, apksigner, zipalign, dalvik-exchange, libandroid-23-java, JDK 17 (Ubuntu packages), and Node for the web part.
set -e; cd "$(dirname "$0")"; unset JAVA_TOOL_OPTIONS _JAVA_OPTIONS; J=/usr/lib/jvm/java-17-openjdk-amd64/bin; A=/usr/lib/android-sdk/platforms/android-23/android.jar
KEY=hamraah.keystore; [ -f $KEY ] || $J/keytool -genkeypair -keystore $KEY -storetype JKS -storepass hamraah-msr -keypass hamraah-msr -alias hamraah -keyalg RSA -keysize 2048 -validity 12000 -dname "CN=Muhammad Saad Razzaq, O=MSR, C=PK" 2>/dev/null
make() { # out folder, source folder, web folder, result
  O=$1; S=$2; mkdir -p $O/gen $O/cls
  aapt package -f -m -J $O/gen -M $S/AndroidManifest.xml -S $S/res -I $A
  $J/javac -encoding UTF-8 -nowarn -Xlint:-options -source 8 -target 8 -bootclasspath $A -d $O/cls $(find $S/src $O/gen -name '*.java')
  /usr/bin/dalvik-exchange --dex --min-sdk-version=21 --output=$O/classes.dex $O/cls
  aapt package -f -M $S/AndroidManifest.xml -S $S/res -A $3 -I $A -F $O/raw.apk; (cd $O && aapt add raw.apk classes.dex >/dev/null); zipalign -f 4 $O/raw.apk $O/aligned.apk
  apksigner sign --ks $KEY --ks-pass pass:hamraah-msr --key-pass pass:hamraah-msr --min-sdk-version 21 --out $4 $O/aligned.apk; apksigner verify --verbose --min-sdk-version 21 $4 | head -2; ls -la $4
}
rm -rf out out-cars; make out . ../web/www ../DriveSense.apk
# the second app has its own name and package, so both can live on one panel
mkdir -p out-cars/s; cp -r AndroidManifest.xml res src out-cars/s/; grep -rl 'com.msr.hamraah' out-cars/s | xargs sed -i 's/com\.msr\.hamraah/com.msr.drivesense.cars/g'; sed -i 's/>DriveSense</>DriveSense Cars</; s/android:label="DriveSense"/android:label="DriveSense Cars"/' out-cars/s/AndroidManifest.xml $(find out-cars/s/res -name '*.xml'); sed -i 's#new File(d, "DriveSense")#new File(d, "DriveSense Cars")#; s#old.isDirectory() \&\& #false \&\& #' out-cars/s/src/com/msr/hamraah/Logs.java
make out-cars out-cars/s ../web/www-cars ../DriveSense-Cars.apk
