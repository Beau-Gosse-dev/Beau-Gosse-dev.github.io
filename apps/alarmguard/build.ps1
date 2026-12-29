# PowerShell 7. Build without network access or third party runtime libraries.
$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
$javaHome = if ($env:JAVA_HOME) { $env:JAVA_HOME } else { (Get-ChildItem .tools\jdk* -Directory | Select-Object -First 1).FullName }
$tools = if (Test-Path .tools\android-16\aapt2.exe) { "$PWD\.tools\android-16" } else {"$env:ANDROID_HOME\build-tools\36.0.0"}
$api = if (Test-Path .tools\android-36\android.jar) { "$PWD\.tools\android-36\android.jar" } else {"$env:ANDROID_HOME\platforms\android-36\android.jar"}
function Invoke-BuildTool($program) { & $program @args; if($LASTEXITCODE){throw "$program exited with $LASTEXITCODE"} }
$java="$javaHome\bin\java.exe"
$src="app\src\main"
$out="build\run-$(Get-Date -Format yyyyMMddHHmmssfff)"
New-Item -Force -ItemType Directory "$out\gen","$out\classes","$out\dex","$out\tests","dist" | Out-Null
Invoke-BuildTool "$javaHome\bin\javac.exe" -encoding UTF-8 -d "$out\tests" "$src\java\dev\alarmguard\Match.java" "$src\java\dev\alarmguard\Urgent.java" tests\MatchTests.java tests\UrgentTests.java
Invoke-BuildTool $java -cp "$out\tests" dev.alarmguard.MatchTests
Invoke-BuildTool $java -cp "$out\tests" dev.alarmguard.UrgentTests
Invoke-BuildTool "$tools\aapt2.exe" compile --dir "$src\res" -o "$out\res.zip"
Invoke-BuildTool "$tools\aapt2.exe" link -o "$out\base.apk" -I $api --manifest "$src\AndroidManifest.xml" --java "$out\gen" "$out\res.zip"
$sources = (Get-ChildItem "$src\java","$out\gen" -Filter *.java -Recurse).FullName
Invoke-BuildTool "$javaHome\bin\javac.exe" -source 8 -target 8 -encoding UTF-8 -bootclasspath "$api;$tools\core-lambda-stubs.jar" -d "$out\classes" @sources
Invoke-BuildTool "$javaHome\bin\jar.exe" cf "$out\classes.jar" -C "$out\classes" .
Invoke-BuildTool $java -cp "$tools\lib\d8.jar" com.android.tools.r8.D8 --release --min-api 26 --lib $api --output "$out\dex" "$out\classes.jar"
Invoke-BuildTool "$javaHome\bin\jar.exe" uf "$out\base.apk" -C "$out\dex" classes.dex
Invoke-BuildTool "$tools\zipalign.exe" -f 4 "$out\base.apk" "$out\aligned.apk"
$keys=Join-Path $env:LOCALAPPDATA 'AlarmGuardSigning'
New-Item -ItemType Directory -Force $keys | Out-Null
$ks="$keys\alarmguard.p12"
$secret="$keys\password.dpapi"
if(!(Test-Path $secret)){
    if(Test-Path $ks){throw 'Missing signing password. Restore it before building.'}
    $value=[Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(36))
    ConvertTo-SecureString $value -AsPlainText -Force | ConvertFrom-SecureString | Set-Content $secret
}
$pass=Get-Content $secret | ConvertTo-SecureString
$env:AG_PASS=[Net.NetworkCredential]::new('signing',$pass).Password
try {
    if(!(Test-Path $ks)){
        Invoke-BuildTool "$javaHome\bin\keytool.exe" -genkeypair -alias alarmguard -keystore $ks -storetype PKCS12 '-storepass:env' AG_PASS '-keypass:env' AG_PASS -keyalg RSA -keysize 3072 -validity 14000 -dname "CN=AlarmGuard Personal"
    }
    $apk="dist\AlarmGuard.apk"
    Invoke-BuildTool $java -jar "$tools\lib\apksigner.jar" sign --ks $ks --ks-pass env:AG_PASS --v4-signing-enabled false --out $apk "$out\aligned.apk"
} finally { $env:AG_PASS=$null }
Invoke-BuildTool $java -jar "$tools\lib\apksigner.jar" verify --verbose --print-certs $apk
Invoke-BuildTool "$tools\zipalign.exe" -c 4 $apk
(Get-FileHash $apk).Hash+'  AlarmGuard.apk' | Set-Content dist\AlarmGuard.sha256 -Encoding ascii
Get-Content dist\AlarmGuard.sha256
